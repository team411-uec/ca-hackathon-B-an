import entryway from "./stories/fixtures/entryway.jpg";
import livingRoom from "./stories/fixtures/living-room.jpg";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@yamada-ui/react";
import { fn } from "storybook/test";
import { App } from "./App.tsx";
import { ApiError } from "./client.ts";
import type { Item } from "./components/items/ItemDetailModal.tsx";

const meta = {
  title: "Registration/Entry",
  component: App,
  parameters: { layout: "fullscreen" },
  args: {
    loadSession: async () => false,
    loadItems: async (): Promise<Item[]> => [],
    loadAreas: async () => [],
    saveItem: async () => ({ id: 1 }),
    onRegistered: fn(),
  },
  decorators: [
    (Story) => (
      <Box w="full" maxW="appScreen" minH="100dvh" mx="auto">
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof App>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithItems: Story = {
  args: {
    locationService: {
      listAreas: async () => [
        { id: 1, name: "リビング", image: { url: livingRoom } },
        { id: 2, name: "玄関", image: { url: entryway } },
      ],
      createArea: async (name, photo) => ({
        id: Date.now(),
        name,
        image: { url: URL.createObjectURL(photo) },
      }),
      save: async () => Date.now(),
    },
    loadItems: async () =>
      [
        "鍵",
        "財布",
        "イヤホン",
        "眼鏡",
        "折りたたみ傘",
        "腕時計",
        "定期入れ",
        "スマートフォン",
        "充電器",
        "旅行用の小物をまとめたポーチ",
      ].map((name, id) => ({
        id,
        name,
        image: { url: id % 2 ? livingRoom : entryway },
        correctLocationDetail: {
          id: 1,
          x: 0.4,
          y: 0.6,
          area: { id: 1, name: "リビング", image: { url: livingRoom } },
        },
        foundLocationDetails:
          id === 0
            ? [
                {
                  id: 2,
                  x: 0.72,
                  y: 0.48,
                  area: { id: 2, name: "玄関", image: { url: entryway } },
                },
                {
                  id: 3,
                  x: 0.7,
                  y: 0.35,
                  area: { id: 1, name: "リビング", image: { url: livingRoom } },
                },
              ]
            : [],
      })),
  },
};

export const AreaLoadFailed: Story = {
  args: {
    loadAreas: async () => {
      throw new ApiError(500, "エリアを読み込めませんでした。");
    },
  },
};

export const SaveFailed: Story = {
  args: {
    saveItem: async () => {
      throw new ApiError(500, "なくしものを登録できませんでした。");
    },
  },
};
