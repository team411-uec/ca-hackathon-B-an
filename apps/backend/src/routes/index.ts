import { Hono } from "hono";
import { authRoute } from "./auth.js";
import { imagesRoute } from "./images.js";
import { locationDetailsRoute } from "./locationDetails.js";
import { lostItemsRoute } from "./lostItems.js";
import { areasRoute } from "./areas.js";

export const apiRoutes = new Hono()
  .route("/auth", authRoute)
  .route("/lost-items", lostItemsRoute)
  .route("/location-details", locationDetailsRoute)
  .route("/areas", areasRoute)
  .route("/images", imagesRoute);
