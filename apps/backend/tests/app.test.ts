import { expect, test } from "vitest";
import { app } from "../src/app.js";

// req base testはあんまりやりたくないので後で消す
test.each(["/api", "/api/unknown"])("%s がエラーになる", async (path) => {
  const response = await app.request(path);
  expect(response.status).toBeGreaterThanOrEqual(400);
  expect(response.status).toBeLessThan(500);
});
