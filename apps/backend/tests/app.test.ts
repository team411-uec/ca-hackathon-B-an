import { expect, test } from "vitest";
import app from "../src/app.js";

test("GET / returns the greeting", async () => {
  const response = await app.request("/");
  expect(response.status).toBe(200);
  expect(await response.text()).toBe("Hello Hono!");
});
