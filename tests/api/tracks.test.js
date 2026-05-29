import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createTrackTestApp } from "./trackTestApp.js";

describe("Track API routes", () => {
  it("requires auth for GET /api/tracks", async () => {
    const { app, controllers } = await createTrackTestApp();

    const response = await request(app).get("/api/tracks");

    expect(response.status).toBe(401);
    expect(controllers.getAllTracks).not.toHaveBeenCalled();
  });

  it("calls getAllTracks for authenticated users", async () => {
    const { app, controllers } = await createTrackTestApp();

    const response = await request(app)
      .get("/api/tracks")
      .set("Authorization", "Bearer test-token");

    expect(response.status).toBe(200);
    expect(controllers.getAllTracks).toHaveBeenCalledTimes(1);
  });

  it("calls getTrackById and forwards id param", async () => {
    const getTrackById = vi.fn((req, res) => {
      res.status(200).json({ success: true, id: req.params.id });
    });

    const { app } = await createTrackTestApp({
      controllerOverrides: {
        getTrackById,
      },
    });

    const response = await request(app)
      .get("/api/tracks/track-123")
      .set("Authorization", "Bearer test-token");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ success: true, id: "track-123" });
    expect(getTrackById).toHaveBeenCalledTimes(1);
  });

  it("blocks non-admin on POST /api/tracks", async () => {
    const { app, controllers } = await createTrackTestApp();

    const response = await request(app)
      .post("/api/tracks")
      .set("Authorization", "Bearer test-token")
      .send({ title: "Backend", description: "Backend onboarding" });

    expect(response.status).toBe(403);
    expect(controllers.createTrack).not.toHaveBeenCalled();
  });

  it("allows admin on POST /api/tracks", async () => {
    const { app, controllers } = await createTrackTestApp();

    const response = await request(app)
      .post("/api/tracks")
      .set("Authorization", "Bearer test-token")
      .set("x-user-role", "ADMIN")
      .send({ title: "Backend", description: "Backend onboarding" });

    expect(response.status).toBe(201);
    expect(controllers.createTrack).toHaveBeenCalledTimes(1);
  });

  it("blocks non-admin on POST /api/tracks/module", async () => {
    const { app, controllers } = await createTrackTestApp();

    const response = await request(app)
      .post("/api/tracks/module")
      .set("Authorization", "Bearer test-token")
      .send({ title: "Intro", trackId: "track-1", order: 1 });

    expect(response.status).toBe(403);
    expect(controllers.createModule).not.toHaveBeenCalled();
  });

  it("allows admin on POST /api/tracks/module", async () => {
    const { app, controllers } = await createTrackTestApp();

    const response = await request(app)
      .post("/api/tracks/module")
      .set("Authorization", "Bearer test-token")
      .set("x-user-role", "ADMIN")
      .send({ title: "Intro", trackId: "track-1", order: 1 });

    expect(response.status).toBe(201);
    expect(controllers.createModule).toHaveBeenCalledTimes(1);
  });

  it("blocks non-admin on POST /api/tracks/task", async () => {
    const { app, controllers } = await createTrackTestApp();

    const response = await request(app)
      .post("/api/tracks/task")
      .set("Authorization", "Bearer test-token")
      .send({ title: "Task 1", moduleId: "module-1", order: 1 });

    expect(response.status).toBe(403);
    expect(controllers.createTask).not.toHaveBeenCalled();
  });

  it("allows admin on POST /api/tracks/task", async () => {
    const { app, controllers } = await createTrackTestApp();

    const response = await request(app)
      .post("/api/tracks/task")
      .set("Authorization", "Bearer test-token")
      .set("x-user-role", "ADMIN")
      .send({ title: "Task 1", moduleId: "module-1", order: 1 });

    expect(response.status).toBe(201);
    expect(controllers.createTask).toHaveBeenCalledTimes(1);
  });
});
