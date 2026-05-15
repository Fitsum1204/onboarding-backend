import { prisma } from "../config/db.js";

// Get all tech stack templates
export const getTechStackTemplates = async (req, res) => {
  try {
    const { department } = req.query;

    const where = department ? { department, isActive: true } : { isActive: true };

    const templates = await prisma.techStackTemplate.findMany({
      where,
      orderBy: { name: "asc" },
    });

    res.json({
      success: true,
      data: templates,
    });
  } catch (error) {
    console.error("Error fetching tech stack templates:", error);
    res.status(500).json({ message: "Failed to fetch tech stack templates" });
  }
};

// Get tech stack template by ID
export const getTechStackTemplateById = async (req, res) => {
  try {
    const { id } = req.params;

    const template = await prisma.techStackTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      return res.status(404).json({ message: "Tech stack template not found" });
    }

    res.json({
      success: true,
      data: template,
    });
  } catch (error) {
    console.error("Error fetching tech stack template:", error);
    res.status(500).json({ message: "Failed to fetch tech stack template" });
  }
};
