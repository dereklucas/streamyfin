import { View, type ViewInstance } from "react-native";
import {
  HeaderIcon,
  type HeaderIconName,
} from "@/components/common/HeaderIcon";
import { Text } from "@/components/common/Text";
import { TVButton } from "@/components/tv/TVButton";
import { useScaledTVTypography } from "@/constants/TVTypography";
import { scaleSize } from "@/utils/scaleSize";

interface Props {
  icon: HeaderIconName;
  /** Drawn beside the icon; a button without one is square. */
  label?: string;
  accessibilityLabel?: string;
  /** Play is solid, the rest are glass. */
  primary?: boolean;
  iconColor?: string;
  /** At the end, after the label. */
  trailing?: React.ReactNode;
  hasTVPreferredFocus?: boolean;
  disabled?: boolean;
  refSetter?: (ref: ViewInstance | null) => void;
  onPress: () => void;
}

/**
 * A button in the row under a title on TV. Its content has one height with a
 * label or without, so that neighbours are as tall as each other.
 */
export const TVTitleButton: React.FC<Props> = ({
  icon,
  label,
  accessibilityLabel,
  primary = false,
  iconColor,
  trailing,
  ...button
}) => {
  const typography = useScaledTVTypography();
  const color = primary ? "#000000" : "#FFFFFF";
  const iconSize = scaleSize(28);
  const height = Math.max(iconSize, Math.round(typography.callout * 1.25));

  return (
    <TVButton
      {...button}
      accessibilityLabel={accessibilityLabel ?? label}
      variant={primary ? "primary" : "glass"}
      square={!label}
    >
      <View
        style={{
          height,
          flexDirection: "row",
          alignItems: "center",
          gap: scaleSize(10),
        }}
      >
        <HeaderIcon
          name={icon}
          size={iconSize}
          tintColor={iconColor ?? color}
        />
        {label && (
          <Text
            numberOfLines={1}
            style={{
              fontSize: typography.callout,
              fontWeight: "bold",
              color,
            }}
          >
            {label}
          </Text>
        )}
        {trailing}
      </View>
    </TVButton>
  );
};
