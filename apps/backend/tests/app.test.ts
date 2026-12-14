import { expect, test } from "vitest";
import { app } from "../src/app.js";

// req base testはあんまりやりたくないので後で消す
test.each(["/api", "/api/unknown"])("GET %s returns a JSON 404", async (path) => {
  const response = await app.request(path);
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "Not Found" });
});
