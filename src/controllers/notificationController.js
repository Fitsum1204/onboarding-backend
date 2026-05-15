// notification.controller.js
import { prisma } from "../config/db.js";

// get notifications
 const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    res.json({ success: true, data: notifications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// mark as read
 const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const updatedNotification = await prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });

    if (updatedNotification.count === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Notification not found" });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// mark all as read
 const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    const updatedNotifications = await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    res.json({ success: true, updatedCount: updatedNotifications.count });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export { getNotifications, markAsRead, markAllAsRead };