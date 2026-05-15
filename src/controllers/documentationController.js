import { prisma } from "../config/db.js";

// Documentation CRUD
const getAllDocumentation = async (req, res) => {
  try {
    const { category, published } = req.query;
    
    const where = {};
    if (category) where.category = category;
    if (published !== undefined) where.isPublished = published === 'true';

    const documentation = await prisma.documentation.findMany({
      where,
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { order: 'asc' },
    });

    res.json({
      success: true,
      data: documentation,
    });
  } catch (error) {
    console.error('Error fetching documentation:', error);
    res.status(500).json({ message: 'Failed to fetch documentation' });
  }
};

const getDocumentationById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const documentation = await prisma.documentation.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!documentation) {
      return res.status(404).json({ message: 'Documentation not found' });
    }

    res.json({
      success: true,
      data: documentation,
    });
  } catch (error) {
    console.error('Error fetching documentation:', error);
    res.status(500).json({ message: 'Failed to fetch documentation' });
  }
};

const createDocumentation = async (req, res) => {
  try {
    const { title, content, category, order, isPublished } = req.body;
    const authorId = req.user.id;

    if (!title || !content || !category) {
      return res.status(400).json({ message: 'Title, content, and category are required' });
    }

    const documentation = await prisma.documentation.create({
      data: {
        title,
        content,
        category,
        order: order || 0,
        isPublished: isPublished || false,
        authorId,
      },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    res.status(201).json({
      success: true,
      message: 'Documentation created successfully',
      data: documentation,
    });
  } catch (error) {
    console.error('Error creating documentation:', error);
    res.status(500).json({ message: 'Failed to create documentation' });
  }
};

const updateDocumentation = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, category, order, isPublished } = req.body;

    const documentation = await prisma.documentation.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(content && { content }),
        ...(category && { category }),
        ...(order !== undefined && { order }),
        ...(isPublished !== undefined && { isPublished }),
      },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    res.json({
      success: true,
      message: 'Documentation updated successfully',
      data: documentation,
    });
  } catch (error) {
    console.error('Error updating documentation:', error);
    res.status(500).json({ message: 'Failed to update documentation' });
  }
};

const deleteDocumentation = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.documentation.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'Documentation deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting documentation:', error);
    res.status(500).json({ message: 'Failed to delete documentation' });
  }
};

// Learning Paths CRUD
const getAllLearningPaths = async (req, res) => {
  try {
    const { department, difficulty, published } = req.query;
    const userId = req.user?.id;

    const where = {};
    if (department) where.department = department;
    if (difficulty) where.difficulty = difficulty;
    if (published !== undefined) where.isPublished = published === 'true';

    const learningPaths = await prisma.learningPath.findMany({
      where,
      include: {
        steps: {
          orderBy: { order: 'asc' },
        },
        _count: {
          select: { steps: true },
        },
        pathProgress: userId ? {
          where: { userId },
        } : false,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Add userProgress to each learning path for easier frontend access
    const learningPathsWithProgress = learningPaths.map(path => ({
      ...path,
      userProgress: path.pathProgress[0] || null,
    }));

    res.json({
      success: true,
      data: learningPathsWithProgress,
    });
  } catch (error) {
    console.error('Error fetching learning paths:', error);
    res.status(500).json({ message: 'Failed to fetch learning paths' });
  }
};

const getLearningPathById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const learningPath = await prisma.learningPath.findUnique({
      where: { id },
      include: {
        steps: {
          orderBy: { order: 'asc' },
        },
        pathProgress: {
          where: { userId },
        },
      },
    });

    if (!learningPath) {
      return res.status(404).json({ message: 'Learning path not found' });
    }

    // Get user's step progress
    const stepProgress = await prisma.stepProgress.findMany({
      where: {
        userId,
        stepId: { in: learningPath.steps.map(step => step.id) },
      },
    });

    const pathWithProgress = {
      ...learningPath,
      steps: learningPath.steps.map(step => ({
        ...step,
        progress: stepProgress.find(p => p.stepId === step.id) || null,
      })),
      userProgress: learningPath.pathProgress[0] || null,
    };

    res.json({
      success: true,
      data: pathWithProgress,
    });
  } catch (error) {
    console.error('Error fetching learning path:', error);
    res.status(500).json({ message: 'Failed to fetch learning path' });
  }
};

const createLearningPath = async (req, res) => {
  try {
    const { title, description, department, difficulty, estimatedHours, isPublished, steps } = req.body;

    if (!title || !description || !department || !difficulty) {
      return res.status(400).json({ message: 'Title, description, department, and difficulty are required' });
    }

    const learningPath = await prisma.learningPath.create({
      data: {
        title,
        description,
        department,
        difficulty,
        estimatedHours: estimatedHours || 0,
        isPublished: isPublished || false,
        steps: steps ? {
          create: steps.map((step, index) => ({
            title: step.title,
            description: step.description,
            content: step.content,
            order: index,
            resources: step.resources || [],
            type: step.type || 'tutorial',
            estimatedMinutes: step.estimatedMinutes || 0,
          })),
        } : undefined,
      },
      include: {
        steps: {
          orderBy: { order: 'asc' },
        },
      },
    });

    res.status(201).json({
      success: true,
      message: 'Learning path created successfully',
      data: learningPath,
    });
  } catch (error) {
    console.error('Error creating learning path:', error);
    res.status(500).json({ message: 'Failed to create learning path' });
  }
};

const updateLearningPath = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, department, difficulty, estimatedHours, isPublished } = req.body;

    const learningPath = await prisma.learningPath.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description && { description }),
        ...(department && { department }),
        ...(difficulty && { difficulty }),
        ...(estimatedHours !== undefined && { estimatedHours }),
        ...(isPublished !== undefined && { isPublished }),
      },
      include: {
        steps: {
          orderBy: { order: 'asc' },
        },
      },
    });

    res.json({
      success: true,
      message: 'Learning path updated successfully',
      data: learningPath,
    });
  } catch (error) {
    console.error('Error updating learning path:', error);
    res.status(500).json({ message: 'Failed to update learning path' });
  }
};

const deleteLearningPath = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.learningPath.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'Learning path deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting learning path:', error);
    res.status(500).json({ message: 'Failed to delete learning path' });
  }
};

// Progress Tracking
const startLearningPath = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const existingProgress = await prisma.pathProgress.findUnique({
      where: {
        userId_pathId: {
          userId,
          pathId: id,
        },
      },
    });

    if (existingProgress) {
      return res.json({
        success: true,
        message: 'Already started this learning path',
        data: existingProgress,
      });
    }

    const progress = await prisma.pathProgress.create({
      data: {
        userId,
        pathId: id,
        currentStep: 0,
        completedSteps: [],
        isCompleted: false,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Learning path started successfully',
      data: progress,
    });
  } catch (error) {
    console.error('Error starting learning path:', error);
    res.status(500).json({ message: 'Failed to start learning path' });
  }
};

const completeStep = async (req, res) => {
  try {
    const { stepId } = req.params;
    const { notes } = req.body;
    const userId = req.user.id;

    const stepProgress = await prisma.stepProgress.upsert({
      where: {
        userId_stepId: {
          userId,
          stepId,
        },
      },
      update: {
        isCompleted: true,
        completedAt: new Date(),
        notes,
      },
      create: {
        userId,
        stepId,
        isCompleted: true,
        completedAt: new Date(),
        notes,
      },
    });

    // Update path progress
    const step = await prisma.learningPathStep.findUnique({
      where: { id: stepId },
      include: { path: true },
    });

    if (step) {
      const pathProgress = await prisma.pathProgress.findUnique({
        where: {
          userId_pathId: {
            userId,
            pathId: step.pathId,
          },
        },
      });

      if (pathProgress) {
        const totalSteps = await prisma.learningPathStep.count({
          where: { pathId: step.pathId },
        });

        const completedSteps = await prisma.stepProgress.count({
          where: {
            userId,
            isCompleted: true,
            step: { pathId: step.pathId },
          },
        });

        const updatedCompletedSteps = [...new Set([...pathProgress.completedSteps, stepId])];
        const isCompleted = completedSteps >= totalSteps;

        await prisma.pathProgress.update({
          where: { id: pathProgress.id },
          data: {
            completedSteps: updatedCompletedSteps,
            currentStep: Math.min(pathProgress.currentStep + 1, totalSteps - 1),
            isCompleted,
            completedAt: isCompleted ? new Date() : null,
          },
        });
      }
    }

    res.json({
      success: true,
      message: 'Step completed successfully',
      data: stepProgress,
    });
  } catch (error) {
    console.error('Error completing step:', error);
    res.status(500).json({ message: 'Failed to complete step' });
  }
};

const getUserProgress = async (req, res) => {
  try {
    const userId = req.user.id;

    const pathProgress = await prisma.pathProgress.findMany({
      where: { userId },
      include: {
        path: {
          include: {
            steps: {
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    res.json({
      success: true,
      data: pathProgress,
    });
  } catch (error) {
    console.error('Error fetching user progress:', error);
    res.status(500).json({ message: 'Failed to fetch user progress' });
  }
};

export {
  // Documentation
  getAllDocumentation,
  getDocumentationById,
  createDocumentation,
  updateDocumentation,
  deleteDocumentation,
  // Learning Paths
  getAllLearningPaths,
  getLearningPathById,
  createLearningPath,
  updateLearningPath,
  deleteLearningPath,
  // Progress
  startLearningPath,
  completeStep,
  getUserProgress,
};
