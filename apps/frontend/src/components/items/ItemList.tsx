import { Box, Grid, Image, Text } from "@yamada-ui/react";
import { useEffect, useState } from "react";
import { apiClient, assertApiSuccess } from "../../client.ts";
import { ItemDetailModal, type Item } from "./ItemDetailModal.tsx";

async function fetchItems(signal: AbortSignal) {
  const response = await apiClient["lost-items"].$get({}, { init: { signal, cache: "no-store" } });
  const status: number = response.status;
  if (status === 401) return null;
  assertApiSuccess(response, "アイテムを読み込めませんでした。");
  return response.json();
}

export type ItemListProps = {
  loadItems?: (signal: AbortSignal) => Promise<Item[] | null>;
};

export function ItemList({
  loadItems = fetchItems,
  onLoginRequiredChange,
}: ItemListProps & { onLoginRequiredChange?: (required: boolean) => void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("読み込み中…");

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void loadItems(signal).then(
      (result) => {
        if (signal.aborted) return;
        onLoginRequiredChange?.(result === null);
        setItems(result ?? []);
        setMessage(
          result === null
            ? "ログインするとアイテムを確認できます"
            : "登録されたアイテムはありません",
        );
      },
      () => {
        if (!signal.aborted) setMessage("アイテムを読み込めませんでした");
      },
    );
    return () => controller.abort();
  }, [loadItems, onLoginRequiredChange]);

  return (
    <Grid
      as="section"
      aria-label="アイテム一覧"
      flex="1"
      minH="0"
      overflowY="auto"
      templateColumns="repeat(2, minmax(0, 1fr))"
      gridAutoRows="max-content"
      alignContent="start"
      gap="4"
      my="5"
      py="1"
    >
      {items.length === 0 && (
        <Text role="status" gridColumn="1 / -1" textAlign="center" fontSize="sm" mt="8">
          {message}
        </Text>
      )}
      {items.map((item) => (
        <Box
          key={item.id}
          as="button"
          type="button"
          aria-haspopup="dialog"
          cursor="pointer"
          onClick={() =>
            void ItemDetailModal.call({
              item,
              reloadItem: async () => {
                const latest = await loadItems(new AbortController().signal);
                return latest?.find((entry) => entry.id === item.id);
              },
              onUpdate: (updated) =>
                setItems((current) =>
                  current.map((entry) => (entry.id === updated.id ? updated : entry)),
                ),
            })
          }
          bg="app.card"
          color="app.heading"
          overflow="hidden"
          borderRadius="0 0 1rem 1rem"
          boxShadow="sm"
        >
          <Box as="span" display="block" w="full" aspectRatio="4 / 3" overflow="hidden">
            <Image src={item.image.url} alt="" loading="lazy" w="full" h="full" objectFit="cover" />
          </Box>
          <Text
            as="span"
            display="block"
            py="3"
            px="2"
            fontWeight="bold"
            truncated
            textAlign="left"
            title={item.name}
          >
            {item.name}
          </Text>
        </Box>
      ))}
    </Grid>
  );
}
