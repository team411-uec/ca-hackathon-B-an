import { createWriteStream } from "node:fs";

export type EventId = "auth:failed" | "other";

const writeStream = createWriteStream(process.env.LOG_FILE || "./logs.txt", { flags: "a" });
writeStream.on("error", (err) => {
  console.error("Failed to write to log file:", err);
});
function out(t: string) {
  writeStream.write(`${t}\n`);
}

function event({
  level,
  id,
  message,
  object,
}: {
  level: "info" | "warn" | "error" | "fatal";
  id: EventId;
  message: string;
  object?: unknown;
}) {
  const timestamp = new Date().toISOString();
  const obj = { t: timestamp, level, id, message, additional: object };
  out(
    JSON.stringify(obj, (_key, value) => {
      if (value instanceof Error) {
        return {
          name: value.name,
          message: value.message,
          stack: value.stack,
        };
      }
      return value;
    }),
  );
}

/**
 * 複数回起きるイベントをちゃんと履歴に残すものはevent
 * とりあえず記録したいのはinfo, warn, error, fatal
 */
export const logger = {
  info: (message: string, object?: unknown) => {
    event({ level: "info", id: "other", message, object });
  },
  warn: (message: string, object?: unknown) => {
    event({ level: "warn", id: "other", message, object });
  },
  error: (message: string, object?: unknown) => {
    event({ level: "error", id: "other", message, object });
  },
  fatal: (message: string, object?: unknown) => {
    event({ level: "fatal", id: "other", message, object });
  },
  event,
};
