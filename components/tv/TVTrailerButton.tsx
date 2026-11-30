import { Ionicons } from "@expo/vector-icons";
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";
import type React from "react";
import { View } from "react-native";
import { useTrailer } from "@/hooks/useTrailer";
import { scaleSize } from "@/utils/scaleSize";
import { TVButton } from "./TVButton";

export interface TVTrailerButtonProps {
  item: BaseItemDto;
}

/**
 * The item page's trailer button: the trailer stored with the item in the
 * app's player, or the remote one in the YouTube app. Absent when there is
 * neither.
 */
export const TVTrailerButton: React.FC<TVTrailerButtonProps> = ({ item }) => {
  const { hasTrailer, playTrailer } = useTrailer(item);
  if (!hasTrailer) return null;

  return (
    <TVButton onPress={() => void playTrailer()} variant='glass' square>
      <View testID='tv-trailer-button'>
        <Ionicons name='film-outline' size={scaleSize(28)} color='#FFFFFF' />
      </View>
    </TVButton>
  );
};
