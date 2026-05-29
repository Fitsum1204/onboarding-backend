import request from "supertest";
import { describe, expect, it } from "vitest";
import { createAuthTestApp } from "./authTestApp.js";

describe("Auth API - session routes", () => {
  it("requires auth for /auth/sessions", async () => {
    const { app, controllers } = await createAuthTestApp();

    const response = await request(app).get("/auth/sessions");

    expect(response.status).toBe(401);
    expect(controllers.getSessions).not.toHaveBeenCalled();
  });

  it("returns session payload for authenticated requests", async () => {
    const { app, controllers } = await createAuthTestApp();

    const response = await request(app)
      .get("/auth/sessions")
      .set("Authorization", "Bearer test-token");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      message: "Sessions retrieved",
    });
    expect(controllers.getSessions).toHaveBeenCalledTimes(1);
  });

  it("requires auth for /auth/logout", async () => {
    const { app, controllers } = await createAuthTestApp();

    const unauthorized = await request(app).post("/auth/logout");

    expect(unauthorized.status).toBe(401);
    expect(controllers.logout).not.toHaveBeenCalled();

    const allowed = await request(app)
      .post("/auth/logout")
      .set("Authorization", "Bearer test-token");

    expect(allowed.status).toBe(200);
    expect(controllers.logout).toHaveBeenCalledTimes(1);
  });

  it("requires auth for /auth/logout-all", async () => {
    const { app, controllers } = await createAuthTestApp();

    const unauthorized = await request(app).post("/auth/logout-all");

    expect(unauthorized.status).toBe(401);
    expect(controllers.logoutAllDevices).not.toHaveBeenCalled();

    const allowed = await request(app)
      .post("/auth/logout-all")
      .set("Authorization", "Bearer test-token");

    expect(allowed.status).toBe(200);
    expect(controllers.logoutAllDevices).toHaveBeenCalledTimes(1);
  });

  it("keeps refresh route public and routed to controller", async () => {
    const { app, controllers } = await createAuthTestApp();

    const response = await request(app).post("/auth/refresh");

    expect(response.status).toBe(200);
    expect(controllers.refreshTokenHandler).toHaveBeenCalledTimes(1);
  });
});
