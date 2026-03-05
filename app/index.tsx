import {
  fetchCurrentWeatherByCoords,
  fetchForecast5ByCoords, // fallback
  fetchHourlyDailyByCoords,
  geocodeCity,
} from "@/scr/api/openweather";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// -------------------- Tipos --------------------
type HourItem = {
  timeLabel: string;
  temp: number;
  pop: number; // 0..1
  rainMm?: number; // mm
  iconName: any;
};

type DayItem = {
  dayLabel: string;
  min: number;
  max: number;
  pop?: number; // 0..1
  iconName: any;
};

type Details = {
  humidity: number | string;
  uv: number | string;
  pop: number | string; // %
  sunrise?: string;
  sunset?: string;
};

type TabKey = "hoy" | "manana" | "10dias";

// -------------------- Pantalla principal --------------------
export default function Home() {
  const [cityInput, setCityInput] = useState<string>("Monterrey");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cityBar, setCityBar] = useState<string>("City / Country");
  const [temp, setTemp] = useState<number | string>("-");
  const [wind, setWind] = useState<string>("-");
  const [humidity, setHumidity] = useState<number | string>("-");
  const [condition, setCondition] = useState<string>("Cloudy");
  const [tab, setTab] = useState<TabKey>("hoy");
  const [hoursToday, setHoursToday] = useState<HourItem[]>([]);
  const [hoursTomorrow, setHoursTomorrow] = useState<HourItem[]>([]);
  const [days10, setDays10] = useState<DayItem[]>([]);
  const [details, setDetails] = useState<Details>({ humidity: "-", uv: "-", pop: "-" });

  const TABS: readonly TabKey[] = ["hoy", "manana", "10dias"] as const;

  // ⛏️ FIX: usar tipo portable para timers (browser/Node)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    search(cityInput);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onChangeCity(text: string) {
    setCityInput(text);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!text || text.trim().length < 2) return;

    debounceRef.current = setTimeout(() => {
      search(text);
    }, 600);
  }

  async function search(text?: string) {
    const q = (text ?? cityInput).trim();
    if (!q) return;

    setLoading(true);
    setError(null);
    try {
      const coords = await geocodeCity(q);
      setCityBar(`${coords.city}${coords.country ? ", " + coords.country : ""}`);

      // Actual: tiempo "now"
      const current = await fetchCurrentWeatherByCoords(coords.lat, coords.lon);
      setTemp(current.temp);
      setWind(current.wind);
      setHumidity(current.humidity);
      setCondition(current.condition ?? "Cloudy");

      // One Call (hourly + daily). Si falla, usamos fallback 5‑day
      try {
        const { today, tomorrow, daily, meta } = await fetchHourlyDailyByCoords(
          coords.lat,
          coords.lon
        );
        setHoursToday(today);
        setHoursTomorrow(tomorrow);
        setDays10(daily);
        setDetails({
          humidity: current.humidity,
          uv: meta.uv ?? "-",
          pop: Math.round((meta.popTodayAvg ?? 0) * 100),
          sunrise: meta.sunrise,
          sunset: meta.sunset,
        });
      } catch {
        // Fallback con 5‑day/3‑hour (aproxima 24h y 5 días)
        const f = await fetchForecast5ByCoords(coords.lat, coords.lon);
        setDays10(f.slice(0, 5));
        setHoursToday([]);
        setHoursTomorrow([]);
        setDetails({ humidity: current.humidity, uv: "-", pop: "-" });
      }
    } catch (e: any) {
      setError(e?.message ?? "Error al consultar los datos");
    } finally {
      setLoading(false);
    }
  }

  return (
    <LinearGradient colors={["#7B5CF3", "#A14BF7"]} style={{ flex: 1 }}>
      <SafeAreaView style={s.container}>
        <KeyboardAvoidingView
          behavior={Platform.select({ ios: "padding", android: undefined })}
          style={{ flex: 1 }}
        >
          {/* Barra superior */}
          <View style={s.topBar}>
            <Text style={s.topBarText}>{cityBar}</Text>
            <Text style={s.topBarText}>
              {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </Text>
          </View>

          {/* Buscador */}
          <View style={s.searchCard}>
            <Ionicons name="search" size={20} color="#FFFFFF" />
            <TextInput
              placeholder="Escribe una ciudad..."
              placeholderTextColor="rgba(255,255,255,0.7)"
              value={cityInput}
              onChangeText={onChangeCity}
              returnKeyType="search"
              onSubmitEditing={() => search()}
              style={s.searchInput}
            />
            <Pressable onPress={() => search()} style={s.searchBtn}>
              {loading ? <ActivityIndicator color="#5E4C00" /> : <Text style={s.searchBtnText}>Buscar</Text>}
            </Pressable>
          </View>

          {/* Ícono + temperatura */}
          <View style={s.iconWrap}>
            <Ionicons name="partly-sunny" size={92} color="#FFD43B" />
          </View>
          <Text style={s.temp}>{typeof temp === "number" ? `${temp}°` : temp}</Text>
          <Text style={s.subtitle}>{condition}</Text>

          {/* Métricas rápidas */}
          <View style={s.metrics}>
            <View style={s.metricItem}>
              <Ionicons name="leaf-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={s.metricText}>Wind: {wind}</Text>
            </View>
            <View style={s.metricItem}>
              <Ionicons name="water-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={s.metricText}>{humidity}%</Text>
            </View>
          </View>

          {/* Error */}
          {error ? <Text style={s.errorText}>⚠️ {error}</Text> : null}

          {/* Tabs HOY / MAÑANA / 10 DÍAS */}
          <View style={s.tabs}>
            {TABS.map((k) => (
              <Pressable
                key={k}
                onPress={() => setTab(k)}
                style={[s.tabBtn, tab === k && s.tabBtnActive]}
              >
                <Text style={s.tabText}>
                  {k === "hoy" ? "HOY" : k === "manana" ? "MAÑANA" : "10 DÍAS"}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Contenido de cada pestaña */}
          {tab !== "10dias" ? (
            <View style={s.panel}>
              {/* Tira de horas */}
              <FlatList
                data={tab === "hoy" ? hoursToday : hoursTomorrow}
                keyExtractor={(_, i) => `${tab}-h-${i}`}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 8 }}
                ListEmptyComponent={<Text style={s.emptyText}>Sin datos horarios (usa One Call para ver más)</Text>}
                renderItem={({ item }) => (
                  <View style={s.hourCard}>
                    <Text style={s.hourText}>{item.timeLabel}</Text>
                    <Ionicons name={item.iconName} size={24} color="#FFFFFF" style={{ marginVertical: 6 }} />
                    <Text style={s.hourTemp}>{Math.round(item.temp)}°</Text>
                    <Text style={s.hourPop}>{Math.round(item.pop * 100)}%</Text>
                  </View>
                )}
              />

              {/* Barra: "probabilidad de precipitaciones" */}
              <View style={s.sectionTitleRow}>
                <Ionicons name="rainy-outline" size={18} color="#FFFFFF" />
                <Text style={s.sectionTitle}> Probabilidad de precipitaciones</Text>
                <Text style={s.sectionBadge}>
                  {typeof details.pop === "number" ? `${details.pop}%` : details.pop}
                </Text>
              </View>

              <MiniBars
                data={(tab === "hoy" ? hoursToday : hoursTomorrow).slice(0, 12).map((h) => ({
                  label: h.timeLabel,
                  value: Math.round(h.pop * 100), // %
                }))}
                unit="%"
              />

              {/* Detalles */}
              <View style={s.detailsCard}>
                <TwoCol label="Humedad" value={`${details.humidity}%`} />
                <TwoCol label="Índice UV" value={`${details.uv}`} />
                <TwoCol
                  label="Posibilidad de lluvia"
                  value={typeof details.pop === "number" ? `${details.pop}%` : `${details.pop}`}
                />
                <TwoCol
                  label="Salida/puesta del sol"
                  value={details.sunrise && details.sunset ? `${details.sunrise}, ${details.sunset}` : "—"}
                />
              </View>

              {/* Gráfico de precipitaciones (riesgo y mm) */}
            </View>
          ) : (
            <View style={s.panel}>
              {/* Lista de 10 días */}
              <FlatList
                data={days10}
                keyExtractor={(_, i) => `d-${i}`}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 8 }}
                ListEmptyComponent={<Text style={s.emptyText}>Sin pronóstico diario</Text>}
                renderItem={({ item }) => (
                  <View style={s.dayCard}>
                    <Text style={s.dayLabel}>{item.dayLabel}</Text>
                    <Ionicons name={item.iconName} size={24} color="#FFFFFF" style={{ marginVertical: 6 }} />
                    <Text style={s.dayRange}>{Math.round(item.min)}° / {Math.round(item.max)}°</Text>
                    {typeof item.pop === "number" ? (
                      <Text style={s.hourPop}>{Math.round(item.pop * 100)}%</Text>
                    ) : null}
                  </View>
                )}
              />
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

// -------------------- Componentes auxiliares --------------------
function TwoCol({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.twoColRow}>
      <Text style={s.twoColLabel}>{label}</Text>
      <Text style={s.twoColValue}>{value}</Text>
    </View>
  );
}

function MiniBars({
  data,
  unit,
}: {
  data: { label: string; value: number }[];
  unit: string;
}) {
  // Altura máx 80
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View style={s.miniBarsWrap}>
      {data.map((d, i) => {
        const h = Math.max(4, Math.round((d.value / max) * 80));
        return (
          <View key={i} style={s.miniBarsBarWrap}>
            <View style={[s.miniBarsBar, { height: h }]} />
            <Text style={s.miniBarsLabel}>{d.label}</Text>
            <Text style={s.miniBarsLabel}>{d.value}{unit}</Text>
          </View>
        );
      })}
    </View>
  );
}

// -------------------- Estilos --------------------
const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, gap: 12 },
  topBar: { marginTop: 8, flexDirection: "row", justifyContent: "space-between" },
  topBarText: { color: "#FFFFFF", opacity: 0.9, fontSize: 14 },
  searchCard: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  searchInput: { flex: 1, color: "#FFFFFF", paddingHorizontal: 8 },
  searchBtn: {
    backgroundColor: "#FFD43B",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  searchBtnText: { color: "#5E4C00", fontWeight: "700" },
  iconWrap: { marginTop: 16, alignItems: "center" },
  temp: { color: "#FFFFFF", fontSize: 56, fontWeight: "800", textAlign: "center", marginTop: 8 },
  subtitle: { color: "#FFFFFF", opacity: 0.9, textAlign: "center", marginTop: 4 },
  metrics: { marginTop: 10, flexDirection: "row", justifyContent: "center", gap: 20 },
  metricItem: { flexDirection: "row", alignItems: "center" },
  metricText: { color: "#FFFFFF" },
  errorText: { color: "#FFD43B", textAlign: "center", marginTop: 6 },
  tabs: { marginTop: 14, flexDirection: "row", justifyContent: "center", gap: 8 },
  tabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  tabBtnActive: { backgroundColor: "rgba(255,255,255,0.28)" },
  tabText: { color: "#FFFFFF", fontWeight: "700" },
  panel: {
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  // Horas
  hourCard: {
    width: 76,
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    marginRight: 8,
    alignItems: "center",
  },
  hourText: { color: "#FFFFFF", opacity: 0.9 },
  hourTemp: { color: "#FFFFFF", fontWeight: "700", marginTop: 2 },
  hourPop: { color: "#FFFFFF", opacity: 0.8, marginTop: 2 },
  emptyText: { color: "#FFFFFF", opacity: 0.8, textAlign: "center", marginVertical: 8 },
  // Sección título
  sectionTitleRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: { color: "#FFFFFF", fontWeight: "700" },
  sectionBadge: {
    marginLeft: "auto",
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    color: "#FFFFFF",
  },
  // Detalles
  detailsCard: {
    marginTop: 10,
    padding: 12,
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 16,
  },
  twoColRow: { flexDirection: "row", justifyContent: "space-between" },
  twoColLabel: { color: "#FFFFFF", opacity: 0.9 },
  twoColValue: { color: "#FFFFFF", fontWeight: "700" },
  // Mini barras
  miniBarsWrap: { flexDirection: "row", alignItems: "flex-end", gap: 6, marginTop: 8 },
  miniBarsBarWrap: { alignItems: "center" },
  miniBarsBar: { width: 10, backgroundColor: "#FFD43B", borderRadius: 6 },
  miniBarsLabel: { color: "#FFFFFF", fontSize: 10, opacity: 0.8, marginTop: 2 },
  // Días
  dayCard: {
    width: 100,
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    marginRight: 8,
    alignItems: "center",
  },
  dayLabel: { color: "#FFFFFF", opacity: 0.9 },
  dayRange: { color: "#FFFFFF", fontWeight: "700", marginTop: 4 },
});
