import { AmiriQuran_400Regular, useFonts } from "@expo-google-fonts/amiri-quran";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { I18nManager, Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NoticeBanner } from "../components/NoticeBanner.tsx";
import { EngineProvider } from "../state/EngineProvider.tsx";
import { colors } from "../theme.ts";

// التطبيق عربي بالكامل: اتجاه من اليمين لليسار.
// على الجوال يُطبَّق الاتجاه بعد أول إعادة تشغيل للتطبيق.
if (Platform.OS !== "web" && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

export default function RootLayout() {
  // خط "أميري قرآن" يدعم علامات الرسم العثماني كاملة على كل الأجهزة.
  useFonts({ AmiriQuran_400Regular });
  return (
    <SafeAreaProvider>
      <EngineProvider>
        <View style={{ flex: 1, direction: "rtl", backgroundColor: colors.background }}>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: colors.background },
              headerTintColor: colors.primary,
              headerTitleStyle: { color: colors.text },
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="reader/[surah]" options={{ title: "القراءة" }} />
          </Stack>
          <NoticeBanner />
        </View>
        <StatusBar style="dark" />
      </EngineProvider>
    </SafeAreaProvider>
  );
}
