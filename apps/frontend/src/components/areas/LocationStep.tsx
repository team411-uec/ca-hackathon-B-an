import { Box, Button, Flex, Image, Text } from "@yamada-ui/react";
import { type ComponentProps, type ReactNode, useState } from "react";
import type { RegistrationArea, RegistrationLocation } from "../../query/registerLostItem.ts";
import { CameraCapture } from "../camera/CameraCapture.tsx";
import { PrimaryActionButton } from "../ui/PrimaryActionButton.tsx";
import { ScreenHeader } from "../ui/ScreenHeader.tsx";
import { AreaNameOverlay } from "./AreaNameOverlay.tsx";
import { AreaPicker } from "./AreaPicker.tsx";
import { LocationPinPicker, type PinPosition } from "./LocationPinPicker.tsx";
import { areaPreview, usePhotoPreview } from "./usePhotoPreview.ts";

type Areas = ComponentProps<typeof AreaPicker>["areas"];

type LocationStepProps = {
  areas: Areas;
  title: string;
  action: string;
  actionIcon?: ReactNode;
  initial?: RegistrationLocation;
  initialUrl?: string;
  reuse?: { area: RegistrationArea; imageUrl: string };
  item?: { name: string; image: { url: string } };
  onBack?: () => void;
  onSelectExistingArea?: (areaId: number) => void;
  backLabel?: string;
  editing?: boolean;
  saveError?: string;
  retryOnly?: boolean;
  onClose?: () => void;
  onSignInAgain?: () => void;
  onConfirm: (location: RegistrationLocation) => void | Promise<void>;
};

export function LocationStep({
  areas,
  title,
  action,
  actionIcon,
  initial,
  initialUrl,
  reuse,
  item,
  onBack,
  onSelectExistingArea,
  backLabel,
  editing,
  saveError,
  retryOnly,
  onClose,
  onSignInAgain,
  onConfirm,
}: LocationStepProps) {
  const [camera, setCamera] = useState(false);
  const [area, setArea] = useState(initial?.area);
  const [pin, setPin] = useState<PinPosition | null>(initial?.pin ?? null);
  const [status, setStatus] = useState<"idle" | "saving" | "submitted" | "failed">("idle");
  const saving = status === "saving";
  const locked = retryOnly || Boolean(onSignInAgain);
  const [capturedUrl, previewPhoto] = usePhotoPreview();
  const shared =
    area?.kind === "new" && reuse?.area.kind === "new" && area.photo === reuse.area.photo;
  const preview = areaPreview(areas, area, shared ? reuse.imageUrl : (capturedUrl ?? initialUrl));

  function choose(next?: RegistrationArea) {
    previewPhoto(next?.kind === "new" && next !== reuse?.area ? next.photo : undefined);
    setArea(next);
    setPin(null);
    setStatus("idle");
  }

  async function confirm() {
    if (!area || !pin || !preview?.name || saving) return;
    setStatus("saving");
    try {
      await onConfirm({ area, pin });
      setStatus("submitted");
    } catch {
      setStatus("failed");
    }
  }

  if (camera) {
    return (
      <CameraCapture
        title="エリアを撮影"
        onClose={() => setCamera(false)}
        onCapture={(photo) => {
          choose({ kind: "new", name: "", photo });
          setCamera(false);
        }}
      />
    );
  }

  const badge = item && (
    <Flex
      align="center"
      gap="2"
      rounded="full"
      bg="app.card"
      p="1"
      pr="3"
      maxW="40%"
      minW="0"
      boxShadow="sm"
    >
      <Image
        src={item.image.url}
        alt=""
        boxSize="8"
        rounded="full"
        objectFit="cover"
        flexShrink="0"
      />
      <Text truncated fontSize="sm" fontWeight="bold" color="app.heading" title={item.name}>
        {item.name}
      </Text>
    </Flex>
  );

  if (!area) {
    return (
      <Box as="main" pt="5" pb="8">
        <ScreenHeader title={title} onBack={onBack} backLabel={backLabel} trailing={badge} />
        <Box mt="clamp(2rem, 9dvh, 4.875rem)">
          <AreaPicker
            areas={areas}
            capturedArea={
              reuse?.area.kind === "new"
                ? {
                    name: reuse.area.name,
                    imageUrl: reuse.imageUrl,
                    onSelect: () => choose(reuse.area),
                  }
                : undefined
            }
            onStartCapture={() => setCamera(true)}
            onSelectArea={
              onSelectExistingArea ?? ((areaId) => choose({ kind: "existing", areaId }))
            }
          />
        </Box>
      </Box>
    );
  }

  if (!preview) return null;
  const directEdit = editing && area === initial?.area;

  return (
    <Box as="main" inert={saving} pt="5" pb="calc(2rem + env(safe-area-inset-bottom))">
      <ScreenHeader
        title={title}
        onBack={locked ? onClose : directEdit ? onBack : () => choose()}
        backLabel={locked ? "アイテム一覧に戻る" : directEdit ? backLabel : "エリア選択に戻る"}
        trailing={badge}
      />
      <Box px="pageGutter" mt="6">
        <LocationPinPicker
          imageUrl={preview.imageUrl}
          readOnly={locked}
          pin={pin}
          photoOverlay={
            area.kind === "existing" || shared || directEdit || locked ? (
              <AreaNameOverlay initialName={preview.name} readOnly />
            ) : (
              <AreaNameOverlay
                initialName={area.name || undefined}
                onConfirmName={(name) => setArea({ ...area, name })}
                onEditName={() => setArea({ ...area, name: "" })}
              />
            )
          }
          onPinChange={setPin}
          onClearPin={locked ? undefined : () => setPin(null)}
        />
        {status === "failed" && (
          <Text role="alert">保存できませんでした。もう一度お試しください。</Text>
        )}
        {status === "submitted" && saveError && (
          <Text mt="4" role="alert">
            {saveError}
          </Text>
        )}
        {onSignInAgain ? (
          <PrimaryActionButton mt="8" onClick={onSignInAgain}>
            ログインに戻る
          </PrimaryActionButton>
        ) : (
          <PrimaryActionButton
            disabled={saving || !pin || !preview.name}
            startIcon={actionIcon}
            mt="8"
            onClick={confirm}
          >
            {saving ? "保存中…" : retryOnly ? "登録を再試行" : action}
          </PrimaryActionButton>
        )}
        {directEdit && (
          <Button type="button" variant="ghost" w="full" mt="3" onClick={() => choose()}>
            エリアを選び直す
          </Button>
        )}
      </Box>
    </Box>
  );
}
