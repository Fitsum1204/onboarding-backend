// Simple test endpoint for debugging connectivity
export const testConnection = async (req, res) => {
  try {
    res.json({
      success: true,
      message: "Backend is connected!",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Backend connection failed",
      error: error.message,
    });
  }
};
