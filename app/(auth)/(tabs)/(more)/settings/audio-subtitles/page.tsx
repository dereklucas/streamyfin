import { Platform, ScrollView, View } from "react-native";
import { MediaProvider } from "@/components/settings/MediaContext";
import { SubtitleToggles } from "@/components/settings/SubtitleToggles";
import { useDismissKeyboardOnLeave } from "@/hooks/useDismissKeyboardOnLeave";
import { useReadableInsets } from "@/hooks/useReadableInsets";

export default function AudioSubtitlesPage() {
  useDismissKeyboardOnLeave();
  const insets = useReadableInsets();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior='automatic'
      contentContainerStyle={{
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View
        className='p-4 flex flex-col'
        style={{ paddingTop: Platform.OS === "android" ? 10 : 0 }}
      >
        <MediaProvider>
          <SubtitleToggles className='mb-4' />
        </MediaProvider>
      </View>
    </ScrollView>
  );
}
