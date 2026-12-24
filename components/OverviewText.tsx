import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  TouchableOpacity,
  useWindowDimensions,
  View,
  type ViewProps,
} from "react-native";
import { Text } from "@/components/common/Text";
import {
  TABLET_OVERVIEW_CHARACTER_LIMIT,
  TABLET_TEXT_MAX_WIDTH,
} from "@/constants/Tablet";
import { isTabletWindow } from "@/utils/tabletLayout";
import { tc } from "@/utils/textTools";

interface Props extends ViewProps {
  text?: string | null;
  characterLimit?: number;
}

export const OverviewText: React.FC<Props> = ({
  text,
  characterLimit: phoneCharacterLimit = 100,
  ...props
}) => {
  // The window can turn into a phone's and back (Split View), so what shows is
  // worked out from whether it is open rather than kept as a number.
  const [isOpen, setIsOpen] = useState(false);
  const isTablet = isTabletWindow(useWindowDimensions());
  const characterLimit = isTablet
    ? TABLET_OVERVIEW_CHARACTER_LIMIT
    : phoneCharacterLimit;
  const { t } = useTranslation();

  if (!text) return null;

  return (
    <View className='flex flex-col' {...props}>
      <Text className='text-lg font-bold mb-2'>{t("item_card.overview")}</Text>
      <TouchableOpacity
        disabled={text.length <= characterLimit}
        onPress={() => setIsOpen((prev) => !prev)}
        style={isTablet ? { maxWidth: TABLET_TEXT_MAX_WIDTH } : undefined}
      >
        <View>
          <Text>{tc(text, isOpen ? text.length : characterLimit)}</Text>
          {text.length > characterLimit && (
            <Text className='text-purple-600 mt-1'>
              {isOpen ? t("item_card.show_less") : t("item_card.show_more")}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
};
