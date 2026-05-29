import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createAuthTestApp } from "./authTestApp.js";

describe("Auth API - login", () => {
  it("returns 400 validation error when password is missing", async () => {
    const { app, controllers } = await createAuthTestApp();

    const response = await request(app)
      .post("/auth/login")
      .send({ email: "intern@example.com" });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      message: "Validation failed",
    });
    expect(controllers.login).not.toHaveBeenCalled();
  });

  it("calls login controller for valid credentials", async () => {
    const { app, controllers } = await createAuthTestApp();

    const response = await request(app).post("/auth/login").send({
      email: "intern@example.com",
      password: "StrongPass123!",
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(controllers.login).toHaveBeenCalledTimes(1);
  });

  it("supports 2FA-required response contract", async () => {
    const loginMock = vi.fn((req, res) =>
      res.status(200).json({
        status: "2FA_REQUIRED",
        message: "Please enter your 2FA code",
        userId: "550e8400-e29b-41d4-a716-446655440000",
      })
    );

    const { app } = await createAuthTestApp({
      controllerOverrides: {
        login: loginMock,
      },
    });

    const response = await request(app).post("/auth/login").send({
      email: "intern@example.com",
      password: "StrongPass123!",
    });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: "2FA_REQUIRED",
      message: "Please enter your 2FA code",
    });
    expect(response.body.userId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
  });

  it("returns 429 when login attempts exceed auth limiter", async () => {
    const { app } = await createAuthTestApp({ authRateLimitMax: 2 });

    const payload = {
      email: "intern@example.com",
      password: "StrongPass123!",
    };

    await request(app).post("/auth/login").send(payload);
    await request(app).post("/auth/login").send(payload);
    const limited = await request(app).post("/auth/login").send(payload);

    expect(limited.status).toBe(429);
    expect(String(limited.text || limited.body?.message || "")).toMatch(/too many authentication attempts/i);
  });
});
