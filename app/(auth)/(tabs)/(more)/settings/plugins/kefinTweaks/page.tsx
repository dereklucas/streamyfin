import { ScrollView, View } from "react-native";
import { KefinTweaksSettings } from "@/components/settings/KefinTweaks";
import { useReadableInsets } from "@/hooks/useReadableInsets";

export default function KefinTweaksPage() {
  const insets = useReadableInsets();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior='automatic'
      contentContainerStyle={{
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View className='px-4 pt-4'>
        <KefinTweaksSettings />
      </View>
    </ScrollView>
  );
}
