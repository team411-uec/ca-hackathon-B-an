import { Hono } from "hono";
import { authRoute } from "./auth.js";
import { imagesRoute } from "./images.js";
import { locationDetailsRoute } from "./locationDetails.js";
import { lostItemsRoute } from "./lostItems.js";
import { areasRoute } from "./areas.js";
import { requireAuth } from "../middleware/auth.js";

export const apiRoutes = new Hono()
  .route("/auth", authRoute)
  .use(requireAuth)
  .get("/me", (c) => {
    c.header("Cache-Control", "no-store");
    return c.json({ userId: c.get("userId") }, 200);
  })
  .route("/lost-items", lostItemsRoute)
  .route("/location-details", locationDetailsRoute)
  .route("/areas", areasRoute)
  .route("/images", imagesRoute);
