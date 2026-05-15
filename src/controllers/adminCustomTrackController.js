import { prisma } from "../config/db.js";

// Get all custom tracks (admin only)
export const getAllCustomTracks = async (req, res) => {
  try {
    const customTracks = await prisma.track.findMany({
      where: {
        trackType: "CUSTOM",
      },
      include: {
        techStackTemplate: true,
        modules: {
          include: {
            tasks: {
              orderBy: { order: "asc" },
            },
          },
          orderBy: { order: "asc" },
        },
        interns: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({
      success: true,
      data: customTracks,
    });
  } catch (error) {
    console.error("Error fetching custom tracks:", error);
    res.status(500).json({ message: "Failed to fetch custom tracks" });
  }
};
