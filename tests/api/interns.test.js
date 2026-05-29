import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createInternTestApp } from "./internTestApp.js";

describe("Intern API routes", () => {
  it("requires auth for GET /api/interns/dashboard", async () => {
    const { app, controllers } = await createInternTestApp();

    const response = await request(app).get("/api/interns/dashboard");

    expect(response.status).toBe(401);
    expect(controllers.getInternDashboard).not.toHaveBeenCalled();
  });

  it("calls getInternDashboard for authenticated users", async () => {
    const { app, controllers } = await createInternTestApp();

    const response = await request(app)
      .get("/api/interns/dashboard")
      .set("Authorization", "Bearer test-token");

    expect(response.status).toBe(200);
    expect(controllers.getInternDashboard).toHaveBeenCalledTimes(1);
  });

  it("blocks non-admin on POST /api/interns", async () => {
    const { app, controllers } = await createInternTestApp();

    const response = await request(app)
      .post("/api/interns")
      .set("Authorization", "Bearer test-token")
      .send({ userId: "user-1", department: "backend" });

    expect(response.status).toBe(403);
    expect(controllers.createIntern).not.toHaveBeenCalled();
  });

  it("allows admin on POST /api/interns", async () => {
    const { app, controllers } = await createInternTestApp();

    const response = await request(app)
      .post("/api/interns")
      .set("Authorization", "Bearer test-token")
      .set("x-user-role", "ADMIN")
      .send({ userId: "user-1", department: "backend" });

    expect(response.status).toBe(201);
    expect(controllers.createIntern).toHaveBeenCalledTimes(1);
  });

  it("forwards createIntern payload for admin calls", async () => {
    const createIntern = vi.fn((req, res) => {
      res.status(201).json({
        success: true,
        received: req.body,
      });
    });

    const { app } = await createInternTestApp({
      controllerOverrides: {
        createIntern,
      },
    });

    const payload = {
      userId: "550e8400-e29b-41d4-a716-446655440000",
      department: "backend",
      mentorId: "550e8400-e29b-41d4-a716-446655440001",
    };

    const response = await request(app)
      .post("/api/interns")
      .set("Authorization", "Bearer test-token")
      .set("x-user-role", "ADMIN")
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ success: true, received: payload });
    expect(createIntern).toHaveBeenCalledTimes(1);
  });
});
