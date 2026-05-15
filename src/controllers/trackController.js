// src/modules/track/track.controller.js
import { prisma } from "../config/db.js";

// ✅ 1. Create Track
export const createTrack = async (req, res) => {
  try {
    const { title, description, department } = req.body;

    const track = await prisma.track.create({
      data: {
        title,
        description,
       // department, // if you added this field (recommended)
      },
    });

    res.status(201).json({ success: true, data: track });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ✅ 2. Create Module
export const createModule = async (req, res) => {
  try {
    const { title, trackId, order } = req.body;

    // Validate input
    if (!title || !trackId || order === undefined) {
      return res.status(400).json({
        success: false,
        message: "title, trackId, and order are required",
      });
    }

    // Check if track exists
    const track = await prisma.track.findUnique({
      where: { id: trackId },
    });

    if (!track) {
      return res.status(400).json({
        success: false,
        message: "Track not found",
        
      });
    }

    const module = await prisma.module.create({
      data: {
        title,
        trackId,
        order,
      },
    });
    console.log("module ==>",module)
    res.status(201).json({ success: true, data: module });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ✅ 3. Create Task
export const createTask = async (req, res) => {
  try {
    const { title, description, moduleId, order } = req.body;

    // Validate input
    if (!title || !moduleId || order === undefined) {
      return res.status(400).json({
        success: false,
        message: "title, moduleId, and order are required",
      });
    }

    // Check if module exists
    const module = await prisma.module.findUnique({
      where: { id: moduleId },
    });

    if (!module) {
      return res.status(400).json({
        success: false,
        message: "Module not found",
      });
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        moduleId,
        order,
        isLocked: true, // default locked
      },
    });

    res.status(201).json({ success: true, data: task });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ✅ 4. Get Full Track (Nested Structure 🔥)
export const getTrackById = async (req, res) => {
  try {
    const { id } = req.params;

    const track = await prisma.track.findUnique({
      where: { id },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: {
            tasks: {
              orderBy: { order: "asc" },
            },
          },
        },
      },
    });

    if (!track) {
      return res.status(404).json({
        success: false,
        message: "Track not found",
      });
    }

    res.status(200).json({ success: true, data: track });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// 5. Get All Tracks
export const getAllTracks = async (req, res) => {
  try {
    const tracks = await prisma.track.findMany({
      where: {
        trackType: "AUTOMATIC", // Only return automatic tracks for public access
      },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: {
            tasks: {
              orderBy: { order: "asc" },
            },
          },
        },
      },
      orderBy: { title: "asc" },
    });

    res.status(200).json({ success: true, data: tracks });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};