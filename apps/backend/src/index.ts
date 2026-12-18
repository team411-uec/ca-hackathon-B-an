import { serve } from "@hono/node-server";
import { app } from "./app.js";
import { deleteExpiredSessions } from "./routes/auth.js";
import { logger } from "./logger.js";
import { ensureEnvFilesLoaded } from "./utils.js";
ensureEnvFilesLoaded();
serve(
  {
    fetch: app.fetch,
    port: process.env.PORT ? parseInt(process.env.PORT, 10) : 3000,
    hostname: process.env.BIND_HOST,
  },
  (info) => {
    logger.info(`Server is running on http://localhost:${info.port}`);
  },
);

deleteExpiredSessions();
setInterval(deleteExpiredSessions, 60 * 60 * 1000);
