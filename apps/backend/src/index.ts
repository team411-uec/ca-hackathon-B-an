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
