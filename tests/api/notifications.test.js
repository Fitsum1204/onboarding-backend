import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createNotificationTestApp } from "./notificationTestApp.js";

describe("Notification API routes", () => {
  it("requires auth for GET /api/notifications", async () => {
    const { app, controllers } = await createNotificationTestApp();

    const response = await request(app).get("/api/notifications");

    expect(response.status).toBe(401);
    expect(controllers.getNotifications).not.toHaveBeenCalled();
  });

  it("calls getNotifications for authenticated user", async () => {
    const { app, controllers } = await createNotificationTestApp();

    const response = await request(app)
      .get("/api/notifications")
      .set("Authorization", "Bearer test-token");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(controllers.getNotifications).toHaveBeenCalledTimes(1);
  });

  it("requires auth for PATCH /api/notifications/read-all", async () => {
    const { app, controllers } = await createNotificationTestApp();

    const response = await request(app).patch("/api/notifications/read-all").send({});

    expect(response.status).toBe(401);
    expect(controllers.markAllAsRead).not.toHaveBeenCalled();
  });

  it("calls markAllAsRead for authenticated user", async () => {
    const { app, controllers } = await createNotificationTestApp();

    const response = await request(app)
      .patch("/api/notifications/read-all")
      .set("Authorization", "Bearer test-token")
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(controllers.markAllAsRead).toHaveBeenCalledTimes(1);
  });

  it("requires auth for PATCH /api/notifications/:id/read", async () => {
    const { app, controllers } = await createNotificationTestApp();

    const response = await request(app).patch("/api/notifications/n-1/read").send({});

    expect(response.status).toBe(401);
    expect(controllers.markAsRead).not.toHaveBeenCalled();
  });

  it("calls markAsRead and forwards route param id", async () => {
    const markAsRead = vi.fn((req, res) => {
      res.status(200).json({ success: true, id: req.params.id, actor: req.user.id });
    });

    const { app } = await createNotificationTestApp({
      controllerOverrides: {
        markAsRead,
      },
    });

    const response = await request(app)
      .patch("/api/notifications/notification-123/read")
      .set("Authorization", "Bearer test-token")
      .send({});

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      id: "notification-123",
      actor: "user-1",
    });
    expect(markAsRead).toHaveBeenCalledTimes(1);
  });
});
