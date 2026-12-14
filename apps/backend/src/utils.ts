import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

export const idParamValidator = zValidator(
  "param",
  z.object({ id: z.string().regex(/^\d+$/).pipe(z.coerce.number<string>().int().positive()) }),
);
