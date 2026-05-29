import request from "supertest";
import { describe, expect, it } from "vitest";
import { createAuthTestApp } from "./authTestApp.js";

describe("Auth API - 2FA routes", () => {
  it("requires auth for /auth/2fa/setup", async () => {
    const { app, controllers } = await createAuthTestApp();

    const response = await request(app).post("/auth/2fa/setup").send({});

    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/no token provided/i);
    expect(controllers.setup2FA).not.toHaveBeenCalled();
  });

  it("calls setup2FA controller when auth token is present", async () => {
    const { app, controllers } = await createAuthTestApp();

    const response = await request(app)
      .post("/auth/2fa/setup")
      .set("Authorization", "Bearer test-token")
      .send({});

    expect(response.status).toBe(200);
    expect(controllers.setup2FA).toHaveBeenCalledTimes(1);
  });

  it("validates token schema for /auth/2fa/verify", async () => {
    const { app, controllers } = await createAuthTestApp();

    const response = await request(app)
      .post("/auth/2fa/verify")
      .set("Authorization", "Bearer test-token")
      .send({ token: "123" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
    expect(controllers.verifyAndEnable2FA).not.toHaveBeenCalled();
  });

  it("validates userId and token schema for /auth/2fa/login", async () => {
    const { app, controllers } = await createAuthTestApp();

    const response = await request(app).post("/auth/2fa/login").send({
      userId: "not-a-uuid",
      token: "abc123",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
    expect(controllers.login2FA).not.toHaveBeenCalled();
  });

  it("calls login2FA with valid payload", async () => {
    const { app, controllers } = await createAuthTestApp();

    const response = await request(app).post("/auth/2fa/login").send({
      userId: "550e8400-e29b-41d4-a716-446655440000",
      token: "123456",
    });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("success");
    expect(controllers.login2FA).toHaveBeenCalledTimes(1);
  });

  it("requires auth and valid token schema for /auth/2fa/disable", async () => {
    const { app, controllers } = await createAuthTestApp();

    const unauthorized = await request(app).post("/auth/2fa/disable").send({ token: "123456" });
    expect(unauthorized.status).toBe(401);
    expect(controllers.disable2FA).not.toHaveBeenCalled();

    const invalid = await request(app)
      .post("/auth/2fa/disable")
      .set("Authorization", "Bearer test-token")
      .send({ token: "123" });

    expect(invalid.status).toBe(400);
    expect(controllers.disable2FA).not.toHaveBeenCalled();

    const valid = await request(app)
      .post("/auth/2fa/disable")
      .set("Authorization", "Bearer test-token")
      .send({ token: "123456" });

    expect(valid.status).toBe(200);
    expect(controllers.disable2FA).toHaveBeenCalledTimes(1);
  });
});
