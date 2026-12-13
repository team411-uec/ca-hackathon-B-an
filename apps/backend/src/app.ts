import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { apiRoutes } from "./routes/index.js";
import { join } from "node:path";

const staticPath = join(import.meta.dirname, "../../frontend/dist/");

export const app = new Hono();
export type AppType = typeof apiRoutes;

app.route("/api", apiRoutes);

// APIルートの未定義は404
app.all("/api", (c) => {
  return c.json({ error: "Not Found" }, 404);
});
app.all("/api/*", (c) => {
  return c.json({ error: "Not Found" }, 404);
});

// クライアントの配信
app.use(
  "*",
  serveStatic({
    root: staticPath,
  }),
);
app.get("/assets/*", (c) => c.notFound());
app.get(
  "*",
  serveStatic({
    path: join(staticPath, "index.html"),
  }),
);
