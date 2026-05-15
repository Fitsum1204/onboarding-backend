import { prisma } from "../config/db.js";

// Save generated custom track to database
export const saveCustomTrack = async (req, res) => {
  try {
    const { title, description, modules, techStackTemplateId, department, skillLevel } = req.body;
    const userId = req.user.id;

    // Limit AI custom-track generation to at most 2 per intern.
    // Count custom tracks linked to this intern by task progress or current assignment.
    const existingCustomTracksCount = await prisma.track.count({
      where: {
        trackType: "CUSTOM",
        OR: [
          {
            modules: {
              some: {
                tasks: {
                  some: {
                    progress: {
                      some: {
                        internId: userId,
                      },
                    },
                  },
                },
              },
            },
          },
          {
            interns: {
              some: {
                userId,
              },
            },
          },
        ],
      },
    });

    if (existingCustomTracksCount >= 2) {
      return res.status(400).json({
        message: "Custom track limit reached. You can only generate up to 2 custom tracks.",
      });
    }

    if (!title || !modules || !Array.isArray(modules) || modules.length === 0) {
      return res.status(400).json({ 
        message: "Title and modules array are required" 
      });
    }

    // Get tech stack template
    const techStackTemplate = await prisma.techStackTemplate.findUnique({
      where: { id: techStackTemplateId },
    });

    if (!techStackTemplate) {
      return res.status(404).json({ message: "Tech stack template not found" });
    }

    // Use transaction with shorter operations
    const result = await prisma.$transaction(async (tx) => {
      // Create the track first
      const track = await tx.track.create({
        data: {
          title,
          description: description || `Custom ${department} track for ${skillLevel} level`,
          trackType: "CUSTOM",
          techStackTemplateId,
        },
      });

      // Create modules and tasks separately
      for (let moduleIndex = 0; moduleIndex < modules.length; moduleIndex++) {
        const module = modules[moduleIndex];
        
        const createdModule = await tx.module.create({
          data: {
            title: module.title,
            order: module.order || moduleIndex + 1,
            trackId: track.id,
          },
        });

        // Create tasks for this module
        const tasks = (module.tasks || []).map((task, taskIndex) => ({
          title: task.title,
          description: task.description,
          order: task.order || taskIndex + 1,
          isLocked: true,
          moduleId: createdModule.id,
        }));

        if (tasks.length > 0) {
          await tx.task.createMany({
            data: tasks,
          });
        }
      }

      return track;
    }, {
      timeout: 10000, // Increase timeout to 10 seconds
    });

    // Update intern profile separately (outside transaction)
    const internProfile = await prisma.internProfile.findUnique({
      where: { userId },
    });

    if (internProfile) {
      await prisma.internProfile.update({
        where: { userId },
        data: { trackId: result.id },
      });
    }

    // Get the complete track with modules and tasks
    const completeTrack = await prisma.track.findUnique({
      where: { id: result.id },
      include: {
        modules: {
          include: {
            tasks: {
              orderBy: { order: "asc" },
            },
          },
          orderBy: { order: "asc" },
        },
      },
    });

    // Initialize task progress for the new track (separate operation)
    if (completeTrack) {
      const taskProgressData = completeTrack.modules.flatMap((module) =>
        module.tasks.map((task) => ({
          taskId: task.id,
          internId: userId,
          isUnlocked: module.order === 1 && task.order === 1,
          isCompleted: false,
        }))
      );

      if (taskProgressData.length > 0) {
        await prisma.taskProgress.createMany({
          data: taskProgressData,
          skipDuplicates: true,
        });
      }
    }

    res.status(201).json({
      success: true,
      data: completeTrack,
    });
  } catch (error) {
    console.error("Error saving custom track:", error);
    res.status(500).json({ message: "Failed to save custom track" });
  }
};

// Switch between automatic and custom tracks
export const switchTrack = async (req, res) => {
  try {
    const { trackId } = req.body;
    const userId = req.user.id;

    if (!trackId) {
      return res.status(400).json({ message: "Track ID is required" });
    }

    // Verify track exists
    const track = await prisma.track.findUnique({
      where: { id: trackId },
      include: {
        modules: {
          include: {
            tasks: true,
          },
        },
      },
    });

    if (!track) {
      return res.status(404).json({ message: "Track not found" });
    }

    // Update intern profile
    const internProfile = await prisma.internProfile.findUnique({
      where: { userId },
    });

    if (!internProfile) {
      return res.status(404).json({ message: "Intern profile not found" });
    }

    await prisma.internProfile.update({
      where: { userId },
      data: { trackId },
    });

    // Initialize task progress for the new track if not exists
    const existingProgress = await prisma.taskProgress.findMany({
      where: {
        internId: userId,
        task: {
          module: {
            trackId: trackId,
          },
        },
      },
    });

    if (existingProgress.length === 0) {
      await prisma.taskProgress.createMany({
        data: track.modules.flatMap((module) =>
          module.tasks.map((task) => ({
            taskId: task.id,
            internId: userId,
            isUnlocked: module.order === 1 && task.order === 1,
            isCompleted: false,
          }))
        ),
        skipDuplicates: true,
      });
    }

    res.json({
      success: true,
      message: "Track switched successfully",
      data: track,
    });
  } catch (error) {
    console.error("Error switching track:", error);
    res.status(500).json({ message: "Failed to switch track" });
  }
};

// Get user's custom tracks
export const getUserCustomTracks = async (req, res) => {
  try {
    const userId = req.user.id;

    const internProfile = await prisma.internProfile.findUnique({
      where: { userId },
      select: { department: true },
    });

    if (!internProfile) {
      return res.status(404).json({ message: "Intern profile not found" });
    }

    const customTracks = await prisma.track.findMany({
      where: {
        trackType: "CUSTOM",
        modules: {
          some: {
            tasks: {
              some: {
                progress: {
                  some: {
                    internId: userId,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        techStackTemplate: true,
        modules: {
          include: {
            tasks: true,
          },
          orderBy: {
            order: "asc",
          },
        },
      },
    });

    const departmentAutomaticTrack = await prisma.track.findFirst({
      where: {
        trackType: "AUTOMATIC",
        title: {
          equals: internProfile.department,
          mode: "insensitive",
        },
      },
      include: {
        techStackTemplate: true,
        modules: {
          include: {
            tasks: true,
          },
          orderBy: {
            order: "asc",
          },
        },
      },
    });

    const switchableTracks = departmentAutomaticTrack
      ? [departmentAutomaticTrack, ...customTracks.filter((track) => track.id !== departmentAutomaticTrack.id)]
      : customTracks;

    res.json({
      success: true,
      data: switchableTracks,
    });
  } catch (error) {
    console.error("Error fetching custom tracks:", error);
    res.status(500).json({ message: "Failed to fetch custom tracks" });
  }
};
