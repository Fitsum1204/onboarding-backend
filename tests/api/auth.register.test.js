import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createAuthTestApp } from "./authTestApp.js";

describe("Auth API - register", () => {
  it("returns 400 validation error when required fields are missing", async () => {
    const { app, controllers } = await createAuthTestApp();

    const response = await request(app).post("/auth/register").send({ email: "user@example.com" });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      message: "Validation failed",
    });
    expect(Array.isArray(response.body.errors)).toBe(true);
    expect(controllers.register).not.toHaveBeenCalled();
  });

  it("calls register controller with valid payload", async () => {
    const { app, controllers } = await createAuthTestApp();

    const payload = {
      email: "new.user@example.com",
      password: "StrongPass123!",
      firstName: "New",
      lastName: "User",
    };

    const response = await request(app).post("/auth/register").send(payload);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(controllers.register).toHaveBeenCalledTimes(1);
    expect(controllers.register.mock.calls[0][0].body).toMatchObject({
      email: payload.email.toLowerCase(),
      firstName: payload.firstName,
      lastName: payload.lastName,
    });
  });

  it("returns 429 after auth rate limit threshold is exceeded", async () => {
    const { app } = await createAuthTestApp({ authRateLimitMax: 2 });

    const payload = {
      email: "rate.limit@example.com",
      password: "StrongPass123!",
      firstName: "Rate",
      lastName: "Limit",
    };

    const first = await request(app).post("/auth/register").send(payload);
    const second = await request(app).post("/auth/register").send(payload);
    const third = await request(app).post("/auth/register").send(payload);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(third.status).toBe(429);
    expect(String(third.text || third.body?.message || "")).toMatch(/too many authentication attempts/i);
  });

  it("enforces admin guard on admin account creation route", async () => {
    const { app, controllers } = await createAuthTestApp();

    const payload = {
      email: "admin@example.com",
      password: "StrongPass123!",
      firstName: "Admin",
      lastName: "User",
    };

    const forbidden = await request(app)
      .post("/auth/admin/create")
      .set("Authorization", "Bearer test-token")
      .send(payload);

    expect(forbidden.status).toBe(403);
    expect(controllers.createAdminAccount).not.toHaveBeenCalled();

    const allowed = await request(app)
      .post("/auth/admin/create")
      .set("Authorization", "Bearer test-token")
      .set("x-user-role", "ADMIN")
      .send(payload);

    expect(allowed.status).toBe(201);
    expect(controllers.createAdminAccount).toHaveBeenCalledTimes(1);
  });
});
