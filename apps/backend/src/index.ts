import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

const envFiles = [
  `.env.${process.env.NODE_ENV}.local`,
  ".env.local",
  `.env.${process.env.NODE_ENV}`,
  ".env",
];

for (const file of envFiles) {
  if (existsSync(file)) {
    loadEnvFile(file);
  }
}

import { serve } from "@hono/node-server";
import { app } from "./app.js";
import { deleteExpiredSessions } from "./routes/auth.js";
import { logger } from "./logger.js";

serve(
  {
    fetch: app.fetch,
    port: 3000,
  },
  (info) => {
    logger.info(`Server is running on http://localhost:${info.port}`);
  },
);

deleteExpiredSessions();
setInterval(deleteExpiredSessions, 60 * 60 * 1000);
