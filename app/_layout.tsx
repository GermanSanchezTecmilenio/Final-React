import { AppProvider } from "@/scr/context/AppContext";
import { Stack } from "expo-router";

export default function Layout() {
  return (
    <AppProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "transparent" },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="about" />
      </Stack>
    </AppProvider>
  );
}
