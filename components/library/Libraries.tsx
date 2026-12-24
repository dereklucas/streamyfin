import { getLibraryApi, getUserViewApi } from "@jellyfin/sdk/lib/utils/api";
import { FlashList } from "@shopify/flash-list";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text } from "@/components/common/Text";
import { Loader } from "@/components/Loader";
import { LibraryItemCard } from "@/components/library/LibraryItemCard";
import { TABLET_LIBRARY_TILE_GAP } from "@/constants/Tablet";
import { useSafeAreaInsets } from "@/hooks/useSafeAreaInsets";
import { apiAtom, userAtom } from "@/providers/JellyfinProvider";
import { useSettings } from "@/utils/atoms/settings";
import { isTabletWindow, libraryTileColumns } from "@/utils/tabletLayout";

export const Libraries: React.FC = () => {
  const [api] = useAtom(apiAtom);
  const [user] = useAtom(userAtom);
  const queryClient = useQueryClient();
  const { settings } = useSettings();

  const { t } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ["user-views", user?.Id],
    queryFn: async () => {
      const response = await getUserViewApi(api!).getUserViews({
        userId: user?.Id,
      });

      return response.data.Items || null;
    },
    staleTime: 60,
    // On logout the cached query refetches with api null and crashes inside
    // the SDK (`configuration` of null).
    enabled: !!api && !!user?.Id,
  });

  // A books library opens the audiobook screens, which TV does not have.
  const libraries = useMemo(
    () =>
      data
        ?.filter((l) => !settings?.hiddenLibraries?.includes(l.Id!))
        .filter((l) => !Platform.isTV || l.CollectionType !== "books") || [],
    [data, settings?.hiddenLibraries],
  );

  useEffect(() => {
    for (const item of data || []) {
      queryClient.prefetchQuery({
        queryKey: ["library", item.Id],
        queryFn: async () => {
          if (!item.Id || !user?.Id || !api) return null;
          const response = await getLibraryApi(api).getItem({
            itemId: item.Id,
            userId: user?.Id,
          });
          return response.data;
        },
        staleTime: 60 * 1000,
      });
    }
  }, [data, api, queryClient, user?.Id]);

  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const isRow = settings?.libraryOptions?.display === "row";
  // A phone's list of full-width banners, on a tablet, is a list of strips a
  // thousand points wide: the artwork goes side by side there instead.
  const isGrid = isTabletWindow(window) && !isRow;
  const columns = isGrid
    ? libraryTileColumns(window.width - insets.left - insets.right)
    : 1;
  // Each cell brings half the gap on either side.
  const sidePadding = isGrid ? 17 - TABLET_LIBRARY_TILE_GAP / 2 : 17;

  if (isLoading)
    return (
      <View className='justify-center items-center h-full'>
        <Loader />
      </View>
    );

  if (!libraries)
    return (
      <View className='h-full w-full flex justify-center items-center'>
        <Text className='text-lg text-neutral-500'>
          {t("library.no_libraries_found")}
        </Text>
      </View>
    );

  return (
    <FlashList
      key={columns}
      numColumns={columns}
      extraData={settings}
      contentInsetAdjustmentBehavior='automatic'
      contentContainerStyle={{
        paddingTop: Platform.OS === "android" ? 17 : 0,
        paddingBottom: 150,
        paddingLeft: insets.left + sidePadding,
        paddingRight: insets.right + sidePadding,
      }}
      data={libraries}
      renderItem={({ item }) =>
        isGrid ? (
          <View style={{ paddingHorizontal: TABLET_LIBRARY_TILE_GAP / 2 }}>
            <LibraryItemCard library={item} isTile />
          </View>
        ) : (
          <LibraryItemCard library={item} />
        )
      }
      keyExtractor={(item) => item.Id || ""}
      ItemSeparatorComponent={() =>
        isRow ? (
          <View
            style={{
              height: StyleSheet.hairlineWidth,
            }}
            className='bg-neutral-800 mx-2 my-4'
          />
        ) : (
          <View style={{ height: isGrid ? TABLET_LIBRARY_TILE_GAP : 16 }} />
        )
      }
    />
  );
};
