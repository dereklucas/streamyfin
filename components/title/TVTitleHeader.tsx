import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { useAtomValue } from "jotai";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Image } from "@/components/common/ServerImage";
import { Text } from "@/components/common/Text";
import { OverviewText } from "@/components/OverviewText";
import { Ratings } from "@/components/Ratings";
import { LOGO_HEIGHT } from "@/constants/Images";
import { TV_TITLE_LOGO_HEIGHT } from "@/constants/TitlePage";
import { useScaledTVTypography } from "@/constants/TVTypography";
import { apiAtom } from "@/providers/JellyfinProvider";
import { useOfflineMode } from "@/providers/OfflineModeProvider";
import { episodeCode } from "@/utils/episodeLabel";
import { getItemImageUrl } from "@/utils/jellyfin/image/getItemImageUrl";
import { scaleSize } from "@/utils/scaleSize";
import { titleFacts } from "@/utils/titleFacts";

const TVTitleLogo: React.FC<{ item: BaseItemDto; name: string }> = ({
  item,
  name,
}) => {
  const typography = useScaledTVTypography();
  const api = useAtomValue(apiAtom);
  const isOffline = useOfflineMode();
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
        style={{
          height: scaleSize(
            TV_TITLE_LOGO_HEIGHT[item.Type === "Series" ? "show" : "film"],
          ),
          width: "80%",
        }}
        contentFit='contain'
        contentPosition='left'
        onError={() => setFailedUrl(url)}
      />
    );
  }
  return (
    <Text
      accessibilityRole='header'
      brandRole='heading'
      numberOfLines={2}
      style={{ fontSize: typography.display, fontWeight: "bold" }}
    >
      {name}
    </Text>
  );
};

interface Props {
  item: BaseItemDto;
  /** Every episode of a show, to count its seasons. */
  episodes?: BaseItemDto[];
}

/**
 * The top of a title's page on TV, above its buttons: the logo or the name, an
 * episode's own name, what it is on one line, and the overview.
 */
export const TVTitleHeader: React.FC<Props> = ({ item, episodes }) => {
  const { t } = useTranslation();
  const typography = useScaledTVTypography();
  const facts = titleFacts(t, item, episodes);
  const isEpisode = item.Type === "Episode";
  const hasRatings = Boolean(
    item.OfficialRating || item.CommunityRating || item.CriticRating,
  );

  return (
    <View style={{ gap: scaleSize(24), marginBottom: scaleSize(24) }}>
      <View style={{ gap: scaleSize(12) }}>
        <TVTitleLogo
          item={item}
          name={(isEpisode ? item.SeriesName : undefined) ?? item.Name ?? ""}
        />
        {isEpisode && (
          <Text style={{ fontSize: typography.body, fontWeight: "600" }}>
            {[episodeCode(item, " "), item.Name].filter(Boolean).join(" · ")}
          </Text>
        )}
      </View>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: scaleSize(18),
          rowGap: scaleSize(12),
        }}
      >
        {/* Left out when empty, or the row's gap would indent the facts. */}
        {hasRatings && (
          <Ratings item={item} style={{ marginTop: 0, gap: scaleSize(12) }} />
        )}
        {Boolean(facts) && (
          <Text style={{ color: "#c4c4c4", fontSize: typography.callout }}>
            {facts}
          </Text>
        )}
      </View>
      <OverviewText text={item.Overview} style={{ alignSelf: "flex-start" }} />
    </View>
  );
};
