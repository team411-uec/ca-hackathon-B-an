import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { ApiError } from "../../client.ts";
import type { FoundLocationService } from "../../foundLocations.ts";
import entryway from "../../stories/fixtures/entryway.jpg";
import livingRoom from "../../stories/fixtures/living-room.jpg";
import { ItemDetail, type Item } from "./ItemDetail.tsx";

const home = { id: 1, name: "玄関", image: { url: entryway } };
const room = { id: 2, name: "リビング", image: { url: livingRoom } };
const item: Item = {
  id: 10,
  name: "家の鍵",
  image: home.image,
  correctLocationDetail: { id: 11, area: home, x: 0.6, y: 0.56, foundCount: 1 },
  foundLocationDetails: [
    { id: 12, area: room, x: 0.32, y: 0.43, foundCount: 3 },
    { id: 13, area: room, x: 0.71, y: 0.67, foundCount: 1 },
  ],
};

const service: FoundLocationService = {
  listAreas: async () => [home, room],
  createArea: async (name, photo) => ({
    id: 3,
    name,
    image: { url: URL.createObjectURL(photo) },
  }),
  save: async () => Date.now(),
  recordExisting: async (_, id) => id,
};

const meta = {
  title: "Items/ItemDetailModal",
  component: ItemDetail,
  parameters: { layout: "fullscreen" },
  args: {
    item,
    service,
    onClose: fn(),
    onUpdate: fn(),
    reloadItem: async () => item,
  },
} satisfies Meta<typeof ItemDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MultiplePins: Story = {};

const openRoom: NonNullable<Story["play"]> = async ({ canvasElement, userEvent }) => {
  const screen = within(canvasElement.ownerDocument.body);
  await userEvent.click(await screen.findByRole("button", { name: /見つけた場所.*リビング/ }));
  await screen.findByRole("button", { name: /リビングのピン1、発見3回/ });
};

export const ChoosePin: Story = { play: openRoom };

export const NewPin: Story = {
  play: async (context) => {
    await openRoom(context);
    const screen = within(context.canvasElement.ownerDocument.body);
    const existing = screen.getByRole("button", { name: /リビングのピン1、発見3回/ });
    await context.userEvent.click(existing);
    await expect(within(existing).getByText("3")).toBeVisible();
    const photo = screen.getByRole("button", { name: /写真にピンを置く/ });
    photo.focus();
    await context.userEvent.keyboard("{ArrowRight}");
    await expect(existing).toHaveAttribute("aria-pressed", "false");
    await context.userEvent.click(screen.getByRole("button", { name: "見つけた場所を登録" }));
    await context.userEvent.click(
      await screen.findByRole("button", { name: /見つけた場所.*リビング/ }),
    );
    await screen.findByRole("button", { name: /リビングのピン3、発見1回/ });
    await expect(screen.getByRole("button", { name: /リビングのピン1、発見3回/ })).toBeVisible();
  },
};

export const RecordHome: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const screen = within(canvasElement.ownerDocument.body);
    const homeCard = () => screen.findByRole("button", { name: /あるべき場所.*玄関/ });
    await userEvent.click(await homeCard());
    const homePin = await screen.findByRole("button", { name: /玄関のピン1、発見1回/ });
    await userEvent.click(homePin);
    await expect(homePin).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "選択を解除" }));
    await expect(homePin).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(homePin);
    await userEvent.click(screen.getByRole("button", { name: "ここで見つけた" }));
    await userEvent.click(await homeCard());
    await screen.findByRole("button", { name: /玄関のピン1、発見2回/ });
    await expect(screen.getAllByRole("button", { name: /玄関のピン/ })).toHaveLength(1);
  },
};

const confirmPin: NonNullable<Story["play"]> = async (context) => {
  await openRoom(context);
  const { canvasElement, userEvent } = context;
  const screen = within(canvasElement.ownerDocument.body);
  await userEvent.click(await screen.findByRole("button", { name: /リビングのピン1、発見3回/ }));
  await userEvent.click(await screen.findByRole("button", { name: "ここで見つけた" }));
};

export const RecordExisting: Story = {
  play: async (context) => {
    await confirmPin(context);
    const screen = within(context.canvasElement.ownerDocument.body);
    await context.userEvent.click(
      await screen.findByRole("button", { name: /見つけた場所.*リビング/ }),
    );
    await screen.findByRole("button", { name: /リビングのピン1、発見4回/ });
    await expect(screen.getAllByRole("button", { name: /リビングのピン/ })).toHaveLength(2);
    await expect(screen.getByRole("button", { name: /リビングのピン2、発見1回/ })).toBeVisible();
  },
};

export const Loading: Story = {
  args: { service: { ...service, recordExisting: () => new Promise<number>(() => {}) } },
  play: confirmPin,
};

export const SaveFailed: Story = {
  args: {
    service: {
      ...service,
      recordExisting: async () => {
        throw new ApiError(400, "見つけた場所を保存できませんでした。");
      },
    },
  },
  play: confirmPin,
};

export const Unconfirmed: Story = {
  args: {
    service: {
      ...service,
      recordExisting: async () => {
        throw new Error("Offline");
      },
    },
    reloadItem: async () => {
      throw new Error("Offline");
    },
  },
  play: confirmPin,
};

export const UpperEdgePin: Story = {
  play: async (context) => {
    await openRoom(context);
    const screen = within(context.canvasElement.ownerDocument.body);
    const photo = screen.getByRole("button", { name: /写真にピンを置く/ });
    const rect = photo.getBoundingClientRect();
    const clientX = Math.round(rect.left + rect.width / 2);
    const clientY = Math.round(rect.top + rect.height * 0.05);
    await context.userEvent.pointer({
      keys: "[MouseLeft]",
      target: photo,
      coords: { clientX, clientY },
    });
    const icon = photo.querySelector("svg");
    await expect(icon).toBeVisible();
    await expect(icon).toHaveStyle({ transform: "none" });
    await expect(icon!.parentElement).toHaveStyle({
      backgroundColor: "rgba(0, 0, 0, 0)",
      outlineStyle: "none",
    });
    await expect(Math.abs(icon!.getBoundingClientRect().bottom - clientY)).toBeLessThan(2);
  },
};
