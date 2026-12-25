import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { useMemo } from "react";
import { resolveItemImage } from "@/utils/jellyfin/image/resolveItemImage";
import { titleColorFromBlurhashes } from "@/utils/titleColor";

const hashesOf = (item: BaseItemDto | null | undefined) =>
  (["poster", "backdrop"] as const).map(
    (kind) => resolveItemImage(item, kind)?.blurhash,
  );

/**
 * The colour of the title on a page, from its poster and else its backdrop; an
 * episode takes its show's. Marigold when neither has one. `fallback` stands in
 * for a show put together from its downloads, which has no images of its own.
 */
export const useTitleColor = (
  item: BaseItemDto | null | undefined,
  fallback?: BaseItemDto | null,
): string =>
  useMemo(
    () => titleColorFromBlurhashes([...hashesOf(item), ...hashesOf(fallback)]),
    [item, fallback],
  );
