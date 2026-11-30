import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";
import { TouchableOpacity, View, type ViewProps } from "react-native";
import { HeaderIcon } from "@/components/common/HeaderIcon";
import { useTrailer } from "@/hooks/useTrailer";
import type { MovieDetails, TvDetails } from "@/utils/seerr/types";

interface Props extends ViewProps {
  item: BaseItemDto | MovieDetails | TvDetails;
}

export const ItemActions = ({ item, ...props }: Props) => {
  const { hasTrailer, playTrailer } = useTrailer(item);

  return (
    <View className='' {...props}>
      {hasTrailer && (
        <TouchableOpacity onPress={() => void playTrailer()}>
          <HeaderIcon name='trailer' />
        </TouchableOpacity>
      )}
    </View>
  );
};
