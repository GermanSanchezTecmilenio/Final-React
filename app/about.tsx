import { LinearGradient } from "expo-linear-gradient";
import { Link } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function About() {
  return (
    <LinearGradient colors={["#7B5CF3", "#A14BF7"]} style={{ flex: 1 }}>
      <SafeAreaView style={s.container}>
        {/* Barra superior (City / Country - 9:00) */}
        <View style={s.topBar}>
          <Text style={s.topBarText}>City / Country</Text>
          <Text style={s.topBarText}>9:00</Text>
        </View>

        {/* Nubecitas y luna decorativas */}
        <View style={s.cloudRow}>
          <Ionicons name="cloud" size={48} color="#FFFFFF" style={{ opacity: 0.9 }} />
          <Ionicons name="moon" size={44} color="#FFD43B" style={{ marginLeft: 8 }} />
        </View>

        {/* Tarjeta central con el título grande */}
        <View style={s.card}>
          <Text style={s.title}>WEATHER{"\n"}FORECASTS</Text>
          <Ionicons name="cloud-outline" size={36} color="#FFFFFF" style={{ alignSelf: "center", marginTop: 16 }} />
        </View>

        {/* Texto descriptivo */}
        <Text style={s.paragraph}>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit.
        </Text>

        {/* Botón Get Started */}
        <Link href="/" asChild>
          <Pressable style={s.cta}>
            <Text style={s.ctaText}>Get Started</Text>
          </Pressable>
        </Link>
      </SafeAreaView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    gap: 24,
  },
  topBar: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  topBarText: { color: "#FFFFFF", opacity: 0.9, fontSize: 14 },
  cloudRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    marginTop: 24,
  },
  card: {
    marginTop: 8,
    paddingVertical: 36,
    paddingHorizontal: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  title: {
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: 1,
    color: "#FFFFFF",
    textAlign: "center",
    fontWeight: "800",
  },
  paragraph: {
    color: "#FFFFFF",
    opacity: 0.85,
    textAlign: "center",
    paddingHorizontal: 16,
  },
  cta: {
    alignSelf: "center",
    backgroundColor: "#FFD43B",
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 28,
    marginTop: 8,
    elevation: 1,
  },
  ctaText: {
    color: "#5E4C00",
    fontWeight: "700",
    fontSize: 16,
  },
});
