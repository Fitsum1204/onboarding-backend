import { request as playwrightRequest, test as base } from "@playwright/test";

import { createApiTestApp } from "./appFactory.js";

export const test = base.extend({
  api: async ({}, use) => {
    const app = createApiTestApp();
    const server = app.listen(0);

    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });

    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Failed to determine API test server address");
    }

    const api = await playwrightRequest.newContext({
      baseURL: `http://127.0.0.1:${address.port}`,
      extraHTTPHeaders: {
        Accept: "application/json",
      },
    });

    try {
      await use(api);
    } finally {
      await api.dispose();
      await new Promise((resolve, reject) => {
        server.close((err) => {
          if (err) {
            reject(err);
            return;
          }
          resolve();
        });
      });
    }
  },
});

export const expect = test.expect;
