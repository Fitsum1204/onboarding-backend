import { expect, test } from "./fixtures.js";

test.describe("Auth API contracts", () => {
  test("POST /auth/register returns validation errors for missing fields", async ({ api }) => {
    const response = await api.post("/auth/register", {
      data: {
        email: "intern@example.com",
      },
    });

    expect(response.status()).toBe(400);

    const body = await response.json();
    expect(body).toMatchObject({
      success: false,
      message: "Validation failed",
    });
    expect(Array.isArray(body.errors)).toBe(true);
  });

  test("POST /auth/login returns validation errors for missing password", async ({ api }) => {
    const response = await api.post("/auth/login", {
      data: {
        email: "intern@example.com",
      },
    });

    expect(response.status()).toBe(400);

    const body = await response.json();
    expect(body).toMatchObject({
      success: false,
      message: "Validation failed",
    });
    expect(Array.isArray(body.errors)).toBe(true);
  });

  test("POST /auth/2fa/login validates userId and token format", async ({ api }) => {
    const response = await api.post("/auth/2fa/login", {
      data: {
        userId: "invalid-user-id",
        token: "abc123",
      },
    });

    expect(response.status()).toBe(400);

    const body = await response.json();
    expect(body).toMatchObject({
      success: false,
      message: "Validation failed",
    });
    expect(Array.isArray(body.errors)).toBe(true);
  });
});
