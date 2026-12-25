import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client/models";
import { useTranslation } from "react-i18next";
import { TouchableOpacity, View } from "react-native";
import { Text } from "@/components/common/Text";
import { useAccentColor } from "@/components/title/TitleStyle";
import useRouter from "@/hooks/useAppRouter";
import { episodeNumberLabel } from "@/utils/episodeLabel";
import { seasonLabel } from "@/utils/seasonLabel";

/** Which episode the page shows, under its show's logo; the season opens it. */
export const EpisodeHeading: React.FC<{ item: BaseItemDto }> = ({ item }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const accent = useAccentColor();
  const season =
    item.SeasonName || item.ParentIndexNumber != null
      ? seasonLabel(t, item.SeasonName, item.ParentIndexNumber)
      : null;
  const number = episodeNumberLabel(t, item.IndexNumber);

  return (
    <View className='px-4 mb-3'>
      <Text
        selectable
        brandRole='heading'
        style={{ fontSize: 24, lineHeight: 30, fontWeight: "bold" }}
      >
        {item.Name}
      </Text>
      <View className='flex-row flex-wrap items-center' style={{ gap: 8 }}>
        {season && (
          <TouchableOpacity
            accessibilityRole='link'
            hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
            disabled={!item.SeriesId}
            onPress={() =>
              router.push(
                `/(auth)/series/${item.SeriesId}?seasonIndex=${item.ParentIndexNumber}`,
              )
            }
          >
            <Text style={{ fontSize: 16, fontWeight: "600", color: accent }}>
              {season}
            </Text>
          </TouchableOpacity>
        )}
        {Boolean(number) && (
          <Text style={{ fontSize: 16, color: "#b3b3b3" }}>{number}</Text>
        )}
      </View>
    </View>
  );
};
