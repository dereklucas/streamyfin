import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { useAtomValue } from "jotai";
import { useMemo, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { Image } from "@/components/common/ServerImage";
import { Text } from "@/components/common/Text";
import { LOGO_HEIGHT } from "@/constants/Images";
import { TABLET_PLAY_ROW_MAX_WIDTH } from "@/constants/Tablet";
import { TITLE_NAME_SIZE } from "@/constants/TitlePage";
import { apiAtom } from "@/providers/JellyfinProvider";
import { useOfflineMode } from "@/providers/OfflineModeProvider";
import { getItemImageUrl } from "@/utils/jellyfin/image/getItemImageUrl";
import { isTabletWindow } from "@/utils/tabletLayout";

/**
 * What a page is about, over its artwork: the logo, or the name where there is
 * none or it did not load. An episode goes by its show. Fills the page's logo
 * slot, LOGO_HEIGHT tall.
 */
export const TitleLogo: React.FC<{ item: BaseItemDto }> = ({ item }) => {
  const api = useAtomValue(apiAtom);
  const isOffline = useOfflineMode();
  const isTablet = isTabletWindow(useWindowDimensions());
  const name =
    (item.Type === "Episode" ? item.SeriesName : undefined) ?? item.Name ?? "";
  const url = useMemo(
    () => getItemImageUrl(api, item, "logo", { height: LOGO_HEIGHT }),
    [api, item],
  );
  // By address: the page swaps its item, and another logo may load.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (url && !isOffline && url !== failedUrl) {
    return (
      <Image
        source={{ uri: url }}
        accessible
        accessibilityRole='header'
        accessibilityLabel={name}
        style={[
          { height: LOGO_HEIGHT, width: "100%" },
          isTablet && {
            maxWidth: TABLET_PLAY_ROW_MAX_WIDTH,
            alignSelf: "flex-start",
          },
        ]}
        contentFit='contain'
        contentPosition={isTablet ? "left" : "center"}
        onError={() => setFailedUrl(url)}
      />
    );
  }

  const [fontSize, lineHeight] = TITLE_NAME_SIZE[isTablet ? "tablet" : "phone"];
  return (
    <View
      style={{ height: LOGO_HEIGHT, width: "100%", justifyContent: "flex-end" }}
    >
      <Text
        accessibilityRole='header'
        brandRole='heading'
        numberOfLines={isTablet ? 2 : 3}
        style={{
          fontSize,
          lineHeight,
          fontWeight: "bold",
          textAlign: isTablet ? "left" : "center",
        }}
      >
        {name}
      </Text>
    </View>
  );
};
