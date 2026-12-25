import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Platform,
  TouchableOpacity,
  useWindowDimensions,
  View,
  type ViewProps,
} from "react-native";
import { Text } from "@/components/common/Text";
import { useAccentColor } from "@/components/title/TitleStyle";
import {
  TABLET_OVERVIEW_CHARACTER_LIMIT,
  TABLET_TEXT_MAX_WIDTH,
} from "@/constants/Tablet";
import { isTabletWindow } from "@/utils/tabletLayout";
import { tc } from "@/utils/textTools";

interface Props extends ViewProps {
  text?: string | null;
  characterLimit?: number;
  /** The same on a tablet, which has more room. */
  tabletCharacterLimit?: number;
}

const TVOverviewText:
  | typeof import("./tv/TVOverviewText").TVOverviewText
  | null = Platform.isTV ? require("./tv/TVOverviewText").TVOverviewText : null;

export const OverviewText: React.FC<Props> = ({
  text,
  characterLimit,
  tabletCharacterLimit,
  ...props
}) => {
  if (!text) return null;

  // Not keyed by text: a refreshed overview would replace the button that waits
  // for the focus while the dialog is open.
  if (TVOverviewText) return <TVOverviewText text={text} {...props} />;

  return (
    <MobileOverviewText
      text={text}
      characterLimit={characterLimit}
      tabletCharacterLimit={tabletCharacterLimit}
      {...props}
    />
  );
};

const MobileOverviewText: React.FC<Props> = ({
  text,
  characterLimit: phoneCharacterLimit = 100,
  tabletCharacterLimit = TABLET_OVERVIEW_CHARACTER_LIMIT,
  ...props
}) => {
  // The window can turn into a phone's and back (Split View), so what shows is
  // worked out from whether it is open rather than kept as a number.
  const [isOpen, setIsOpen] = useState(false);
  const isTablet = isTabletWindow(useWindowDimensions());
  const characterLimit = isTablet ? tabletCharacterLimit : phoneCharacterLimit;
  const { t } = useTranslation();
  const accent = useAccentColor();

  if (!text) return null;

  return (
    <View className='flex flex-col' {...props}>
      <Text brandRole='heading' className='text-lg font-bold mb-2'>
        {t("item_card.overview")}
      </Text>
      <TouchableOpacity
        disabled={text.length <= characterLimit}
        onPress={() => setIsOpen((prev) => !prev)}
        style={isTablet ? { maxWidth: TABLET_TEXT_MAX_WIDTH } : undefined}
      >
        <View>
          <Text>{tc(text, isOpen ? text.length : characterLimit)}</Text>
          {text.length > characterLimit && (
            <Text className='mt-1' style={{ color: accent }}>
              {isOpen ? t("item_card.show_less") : t("item_card.show_more")}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
};
