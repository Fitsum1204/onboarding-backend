import request from "supertest";
import { describe, expect, it } from "vitest";
import { createSubmissionTestApp } from "./submissionTestApp.js";

describe("Submission API routes", () => {
  it("requires auth for POST /api/submissions", async () => {
    const { app, controllers } = await createSubmissionTestApp();

    const response = await request(app).post("/api/submissions").send({});

    expect(response.status).toBe(401);
    expect(controllers.submitTask).not.toHaveBeenCalled();
  });

  it("validates body for POST /api/submissions", async () => {
    const { app, controllers } = await createSubmissionTestApp();

    const response = await request(app)
      .post("/api/submissions")
      .set("Authorization", "Bearer test-token")
      .send({ taskId: "invalid-id", githubUrl: "not-github" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
    expect(controllers.submitTask).not.toHaveBeenCalled();
  });

  it("calls submitTask with valid payload", async () => {
    const { app, controllers } = await createSubmissionTestApp();

    const response = await request(app)
      .post("/api/submissions")
      .set("Authorization", "Bearer test-token")
      .send({
        taskId: "550e8400-e29b-41d4-a716-446655440000",
        githubUrl: "https://github.com/example/repo",
        note: "Initial submission",
      });

    expect(response.status).toBe(201);
    expect(controllers.submitTask).toHaveBeenCalledTimes(1);
  });

  it("validates params/body for PUT /api/submissions/:taskId", async () => {
    const { app, controllers } = await createSubmissionTestApp();

    const response = await request(app)
      .put("/api/submissions/not-a-uuid")
      .set("Authorization", "Bearer test-token")
      .send({ githubUrl: "invalid-url" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
    expect(controllers.updateSubmission).not.toHaveBeenCalled();
  });

  it("calls updateSubmission for valid PUT payload", async () => {
    const { app, controllers } = await createSubmissionTestApp();

    const response = await request(app)
      .put("/api/submissions/550e8400-e29b-41d4-a716-446655440000")
      .set("Authorization", "Bearer test-token")
      .send({
        githubUrl: "github.com/example/updated-repo",
        note: "Updated after feedback",
      });

    expect(response.status).toBe(200);
    expect(controllers.updateSubmission).toHaveBeenCalledTimes(1);
  });

  it("requires auth for GET /api/submissions/me", async () => {
    const { app, controllers } = await createSubmissionTestApp();

    const response = await request(app).get("/api/submissions/me");

    expect(response.status).toBe(401);
    expect(controllers.getMySubmissions).not.toHaveBeenCalled();
  });

  it("calls getMySubmissions for authenticated user", async () => {
    const { app, controllers } = await createSubmissionTestApp();

    const response = await request(app)
      .get("/api/submissions/me")
      .set("Authorization", "Bearer test-token");

    expect(response.status).toBe(200);
    expect(controllers.getMySubmissions).toHaveBeenCalledTimes(1);
  });

  it("blocks non-admin from PATCH /api/submissions/:id/review", async () => {
    const { app, controllers } = await createSubmissionTestApp();

    const response = await request(app)
      .patch("/api/submissions/550e8400-e29b-41d4-a716-446655440000/review")
      .set("Authorization", "Bearer test-token")
      .send({ status: "APPROVED", feedback: "Good work" });

    expect(response.status).toBe(403);
    expect(controllers.reviewSubmission).not.toHaveBeenCalled();
  });

  it("validates params/body for admin review route", async () => {
    const { app, controllers } = await createSubmissionTestApp();

    const response = await request(app)
      .patch("/api/submissions/not-a-uuid/review")
      .set("Authorization", "Bearer test-token")
      .set("x-user-role", "ADMIN")
      .send({ status: "NOT_VALID" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
    expect(controllers.reviewSubmission).not.toHaveBeenCalled();
  });

  it("calls reviewSubmission for valid admin review", async () => {
    const { app, controllers } = await createSubmissionTestApp();

    const response = await request(app)
      .patch("/api/submissions/550e8400-e29b-41d4-a716-446655440000/review")
      .set("Authorization", "Bearer test-token")
      .set("x-user-role", "ADMIN")
      .send({ status: "REJECTED", feedback: "Please improve tests" });

    expect(response.status).toBe(200);
    expect(controllers.reviewSubmission).toHaveBeenCalledTimes(1);
  });
});
