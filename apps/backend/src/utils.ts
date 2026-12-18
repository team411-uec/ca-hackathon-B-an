import { zValidator } from "@hono/zod-validator";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { z } from "zod";

export const idParamValidator = zValidator(
  "param",
  z.object({ id: z.string().regex(/^\d+$/).pipe(z.coerce.number<string>().int().positive()) }),
);

export const getImageRef = (imageId: string) => ({ id: imageId, url: `/api/images/${imageId}` });

const envFiles = [
  `.env.${process.env.NODE_ENV}.local`,
  ".env.local",
  `.env.${process.env.NODE_ENV}`,
  ".env",
];

export const ensureEnvFilesLoaded = () => {
  for (const file of envFiles) {
    if (existsSync(file)) {
      loadEnvFile(file);
    }
  }
};
