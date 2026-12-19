import { createCallable } from "react-call";
import { foundLocations, type FoundLocationService } from "../../foundLocations.ts";
import { ItemDetail, type DetailProps } from "./ItemDetail.tsx";

export type { Item } from "./ItemDetail.tsx";

export const ItemDetailModal = createCallable<
  DetailProps,
  void,
  { service?: FoundLocationService }
>(({ call, ...props }) => (
  <ItemDetail {...props} service={call.root.service ?? foundLocations} onClose={() => call.end()} />
));
