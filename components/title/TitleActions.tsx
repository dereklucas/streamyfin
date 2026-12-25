import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import type { PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import { TouchableOpacity, useWindowDimensions, View } from "react-native";
import {
  HeaderIcon,
  type HeaderIconName,
} from "@/components/common/HeaderIcon";
import { Text } from "@/components/common/Text";
import { UnplayableNotice } from "@/components/item/UnplayableNotice";
import { OverviewText } from "@/components/OverviewText";
import { Ratings } from "@/components/Ratings";
import { useAccentColor } from "@/components/title/TitleStyle";
import {
  TABLET_PLAY_ROW_MAX_WIDTH,
  TABLET_TEXT_MAX_WIDTH,
  TABLET_UPRIGHT_OVERVIEW_CHARACTER_LIMIT,
} from "@/constants/Tablet";
import {
  TITLE_BUTTON_BACKGROUND,
  TITLE_COLUMN_GAP,
  TITLE_OVERVIEW_CHARACTER_LIMIT,
  TITLE_PROGRESS_HEIGHT,
  TITLE_PROGRESS_TRACK,
} from "@/constants/TitlePage";
import { useJellyfinWatchlist } from "@/hooks/useJellyfinWatchlist";
import { useTrailer } from "@/hooks/useTrailer";
import { useOfflineMode } from "@/providers/OfflineModeProvider";
import { isPlayableItem } from "@/utils/jellyfin/media/isPlayableItem";
import { canWatchlist } from "@/utils/jellyfin/watchlist";
import { isTabletWindow } from "@/utils/tabletLayout";
import { titleFacts } from "@/utils/titleFacts";

const GreyButton: React.FC<{
  icon: HeaderIconName;
  label: string;
  accessibilityLabel?: string;
  iconColor?: string;
  disabled?: boolean;
  onPress: () => void;
}> = ({ icon, label, accessibilityLabel, iconColor, disabled, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    disabled={disabled}
    accessibilityRole='button'
    accessibilityLabel={accessibilityLabel ?? label}
    className='flex-1 flex-row items-center justify-center h-12 rounded-full px-3'
    style={{
      backgroundColor: TITLE_BUTTON_BACKGROUND,
      gap: 10,
      opacity: disabled ? 0.5 : 1,
    }}
  >
    <HeaderIcon name={icon} size={20} tintColor={iconColor} />
    <Text
      numberOfLines={1}
      style={{ fontSize: 16, fontWeight: "600", flexShrink: 1 }}
    >
      {label}
    </Text>
  </TouchableOpacity>
);

const ProgressLine: React.FC<{ item: BaseItemDto }> = ({ item }) => {
  const color = useAccentColor();
  const position = item.UserData?.PlaybackPositionTicks ?? 0;
  if (position <= 0 || !item.RunTimeTicks) return null;
  return (
    <View
      testID='title-progress'
      style={{
        height: TITLE_PROGRESS_HEIGHT,
        borderRadius: TITLE_PROGRESS_HEIGHT / 2,
        overflow: "hidden",
        backgroundColor: TITLE_PROGRESS_TRACK,
      }}
    >
      <View
        style={{
          height: "100%",
          width: `${Math.min(1, position / item.RunTimeTicks) * 100}%`,
          backgroundColor: color,
        }}
      />
    </View>
  );
};

const SecondaryButtons: React.FC<{
  item: BaseItemDto;
  episode?: BaseItemDto;
}> = ({ item, episode }) => {
  const { t } = useTranslation();
  const accent = useAccentColor();
  const openTrailer = useTrailer(item);
  const canSave = canWatchlist(item);
  const { isSaved, toggle, isReady } = useJellyfinWatchlist(item, {
    episode,
    enabled: canSave,
  });

  if (!openTrailer && !canSave) return null;
  return (
    <View className='flex-row' style={{ gap: 12 }}>
      {openTrailer && (
        <GreyButton
          icon='trailer'
          label={t("item_card.trailer")}
          onPress={() => void openTrailer()}
        />
      )}
      {canSave && (
        <GreyButton
          icon={isSaved ? "watchlisted" : "watchlist"}
          iconColor={isSaved ? accent : undefined}
          label={t("item_card.watchlist")}
          accessibilityLabel={t(
            isSaved
              ? "watchlists.remove_from_watchlist"
              : "watchlists.add_to_watchlist",
          )}
          disabled={!isReady}
          onPress={toggle}
        />
      )}
    </View>
  );
};

interface Props {
  /** What the page is about. */
  item: BaseItemDto;
  /** What Play plays, whose progress shows: the item, or a show's episode. */
  playing?: BaseItemDto;
  /** Every episode of a show, to count its seasons. */
  episodes?: BaseItemDto[];
}

/**
 * The top of a title's page under its logo: what it is, Play (the children, in
 * a row), the trailer and the watchlist, and the overview. On a tablet the
 * overview stands beside the buttons, upright too: they are only so wide.
 */
export const TitleActions: React.FC<PropsWithChildren<Props>> = ({
  item,
  playing,
  episodes,
  children,
}) => {
  const { t } = useTranslation();
  const isOffline = useOfflineMode();
  const window = useWindowDimensions();
  const isTablet = isTabletWindow(window);
  const isUpright = window.height > window.width;
  const facts = titleFacts(t, item, episodes);
  const isSeries = item.Type === "Series";
  const hasRatings = Boolean(
    item.OfficialRating || item.CommunityRating || item.CriticRating,
  );

  return (
    <View className='px-4 mb-6' style={{ gap: 14 }}>
      <View
        className='flex flex-row flex-wrap items-center'
        style={{ columnGap: 16, rowGap: 10 }}
      >
        {/* Left out when empty, or the row's gap would indent the facts.
            Centred on them, without the margin it has under a title. */}
        {hasRatings && <Ratings item={item} style={{ marginTop: 0 }} />}
        {Boolean(facts) && (
          <Text style={{ color: "#b3b3b3", fontSize: 16, lineHeight: 22 }}>
            {facts}
          </Text>
        )}
      </View>

      <View
        style={
          isTablet
            ? { flexDirection: "row", gap: TITLE_COLUMN_GAP }
            : { gap: 24 }
        }
      >
        <View
          style={[
            { gap: 14 },
            isTablet && { flex: 1, maxWidth: TABLET_PLAY_ROW_MAX_WIDTH },
          ]}
        >
          {/* A Book, a Season or a folder can land here (home rows, a deep
              link) but has no stream: say so rather than offer a Play button
              that cannot work. */}
          {isSeries || isPlayableItem(item) ? (
            <View className='flex-row items-start' style={{ gap: 12 }}>
              {children}
            </View>
          ) : (
            <UnplayableNotice item={item} />
          )}
          {playing && <ProgressLine item={playing} />}
          {!isOffline && <SecondaryButtons item={item} episode={playing} />}
        </View>
        <OverviewText
          text={item.Overview}
          characterLimit={TITLE_OVERVIEW_CHARACTER_LIMIT}
          tabletCharacterLimit={
            isUpright ? TABLET_UPRIGHT_OVERVIEW_CHARACTER_LIMIT : undefined
          }
          style={
            isTablet ? { flex: 1, maxWidth: TABLET_TEXT_MAX_WIDTH } : undefined
          }
        />
      </View>
    </View>
  );
};
