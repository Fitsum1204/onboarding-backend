import { expect, test } from "./fixtures.js";

test.describe("Protected route contracts", () => {
  test("GET /api/notifications rejects unauthenticated requests", async ({ api }) => {
    const response = await api.get("/api/notifications");

    expect(response.status()).toBe(401);

    const body = await response.json();
    expect(body).toMatchObject({
      message: "1. No token provided",
    });
  });

  test("POST /api/submissions rejects unauthenticated requests", async ({ api }) => {
    const response = await api.post("/api/submissions", {
      data: {
        taskId: "550e8400-e29b-41d4-a716-446655440000",
        githubUrl: "https://github.com/example/repo",
      },
    });

    expect(response.status()).toBe(401);

    const body = await response.json();
    expect(body).toMatchObject({
      message: "1. No token provided",
    });
  });

  test("Unknown route returns JSON 404 contract", async ({ api }) => {
    const response = await api.get("/missing-route");

    expect(response.status()).toBe(404);

    const body = await response.json();
    expect(body).toEqual({
      success: false,
      message: "Route not found",
    });
  });
});
