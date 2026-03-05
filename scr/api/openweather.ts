// ===============================================================
//  OpenWeather + Open‑Meteo API utils (TypeScript friendly)
//  - Tipado completo para evitar "implicitly has 'any' type"
//  - URLs correctas (sin &amp;)
// ===============================================================

/** --------- Tipos de datos mínimos usados en el código --------- */
type OWGeocodeItem = {
  name: string;
  lat: number;
  lon: number;
  country?: string;
  local_names?: Record<string, string>;
};

type OWCurrent = {
  wind?: { speed?: number };
  main?: { humidity?: number; temp?: number };
  weather?: { description?: string }[];
};

type OWForecastItem = {
  dt: number; // epoch (s)
  main: { temp_min: number; temp_max: number };
  weather?: { icon?: string }[];
};

type OWForecast5 = { list?: OWForecastItem[] };

type OMHourly = {
  time?: string[];
  temperature_2m?: number[];
  precipitation_probability?: number[];
  precipitation?: number[];
};

type OMDaily = {
  time?: string[];
  temperature_2m_min?: number[];
  temperature_2m_max?: number[];
  precipitation_probability_max?: number[];
  uv_index_max?: number[];
  sunrise?: string[];
  sunset?: string[];
};

type OMOneCall = { hourly?: OMHourly; daily?: OMDaily };

export type Coords = { lat: number; lon: number; city: string; country?: string };

/** --------- Config --------- */
// Expo recomienda prefijo EXPO_PUBLIC_ para uso en cliente
const API =
  process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY ||
  process.env.OPENWEATHER_API_KEY;

const BASE =
  process.env.EXPO_PUBLIC_OPENWEATHER_BASE ||
  "https://api.openweathermap.org";

/** ===============================================================
 *  GEOCODING — OpenWeather
 * =============================================================== */
export async function geocodeCity(q: string): Promise<Coords> {
  if (!API) throw new Error("Falta API key de OpenWeather");

  const url = `${BASE}/geo/1.0/direct?q=${encodeURIComponent(q)}&limit=1&appid=${API}`;
  console.log("[OW] Geocode URL:", url);

  const r = await fetch(url);
  console.log("[OW] Geocode status:", r.status);

  if (!r.ok) throw new Error("Geocoding falló");

  const arr: OWGeocodeItem[] = await r.json();
  if (!arr?.length) throw new Error("Ciudad no encontrada");

  const it = arr[0];
  return {
    lat: it.lat,
    lon: it.lon,
    city: it?.local_names?.es || it.name,
    country: it.country,
  };
}

/** ===============================================================
 *  CLIMA ACTUAL — OpenWeather
 * =============================================================== */
export async function fetchCurrentWeatherByCoords(lat: number, lon: number) {
  if (!API) throw new Error("Falta API key de OpenWeather");

  const url = `${BASE}/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API}&units=metric&lang=es`;
  console.log("[OW] Current URL:", url);

  const r = await fetch(url);
  console.log("[OW] Current status:", r.status);

  if (!r.ok) throw new Error("Clima actual falló");

  const j: OWCurrent = await r.json();
  const wind = `${Math.round(((j.wind?.speed ?? 0) as number) * 3.6)} km/h`;
  const humidity = Math.round((j.main?.humidity ?? 0) as number);
  const temp = Math.round((j.main?.temp ?? 0) as number);
  const condition = j.weather?.[0]?.description ?? "Cloudy";

  return { wind, humidity, temp, condition };
}

/** ===============================================================
 *  Icon mapping OpenWeather → Ionicons
 * =============================================================== */
function iconMap(owIcon?: string): any {
  const base = owIcon?.slice(0, 2);
  switch (base) {
    case "01": return "sunny";
    case "02": return "partly-sunny";
    case "03": return "cloud-outline";
    case "04": return "cloud";
    case "09": return "rainy-outline";
    case "10": return "rainy";
    case "11": return "thunderstorm-outline";
    case "13": return "snow-outline";
    case "50": return "cloudy-outline";
    default:   return "cloud";
  }
}

/** ===============================================================
 *  ONE CALL GRATIS — Open‑Meteo (hourly + daily 10 días)
 * =============================================================== */
export async function fetchHourlyDailyByCoords(
  lat: number,
  lon: number
): Promise<{
  today: { timeLabel: string; temp: number; pop: number; rainMm?: number; iconName: any }[];
  tomorrow: { timeLabel: string; temp: number; pop: number; rainMm?: number; iconName: any }[];
  daily: { dayLabel: string; min: number; max: number; pop?: number; iconName: any }[];
  meta: { uv?: number; popTodayAvg?: number; sunrise?: string; sunset?: string };
}> {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&hourly=temperature_2m,precipitation_probability,precipitation` +
    `&daily=temperature_2m_max,temperature_2m_min,uv_index_max,sunrise,sunset,precipitation_probability_max` +
    `&timezone=auto&forecast_days=10`;

  console.log("[OM] OneCall URL:", url);

  const r = await fetch(url);
  console.log("[OM] OneCall status:", r.status);

  if (!r.ok) throw new Error("No se pudo obtener pronóstico horario/diario");

  const j: OMOneCall = await r.json();

  // ----- Hourly data -----
  const H: string[] = j?.hourly?.time ?? [];
  const T: number[] = j?.hourly?.temperature_2m ?? [];
  const P: number[] = j?.hourly?.precipitation_probability ?? [];
  const R: number[] = j?.hourly?.precipitation ?? [];

  const fmtHour = (s: string) =>
    new Date(s).toLocaleTimeString([], { hour: "2-digit" });

  const todayStr = new Date().toISOString().slice(0, 10);
  const dTomorrow = new Date();
  dTomorrow.setDate(dTomorrow.getDate() + 1);
  const tomorrowStr = dTomorrow.toISOString().slice(0, 10);

  const iconFromPopPercent = (popPercent: number) => {
    if (popPercent >= 60) return "rainy";
    if (popPercent >= 30) return "cloudy";
    return "partly-sunny";
  };

  const makeHour = (i: number) => ({
    timeLabel: fmtHour(H[i]),
    temp: Math.round(T[i]),
    pop: (P?.[i] ?? 0) / 100,
    rainMm: R?.[i],
    iconName: iconFromPopPercent(P?.[i] ?? 0),
  });

  const idxToday: number[] = H.map((t: string, i: number) => ({ t, i }))
    .filter((x: { t: string; i: number }) => x.t.startsWith(todayStr))
    .map((x: { t: string; i: number }) => x.i);

  const idxTomorrow: number[] = H.map((t: string, i: number) => ({ t, i }))
    .filter((x: { t: string; i: number }) => x.t.startsWith(tomorrowStr))
    .map((x: { t: string; i: number }) => x.i);

  const today = idxToday.map(makeHour);
  const tomorrow = idxTomorrow.map(makeHour);

  // ----- Daily 10 days -----
  const days: string[] = j?.daily?.time ?? [];
  const tmin: number[] = j?.daily?.temperature_2m_min ?? [];
  const tmax: number[] = j?.daily?.temperature_2m_max ?? [];
  const popMax: number[] = j?.daily?.precipitation_probability_max ?? [];

  const daily = days.map((d: string, k: number) => ({
    dayLabel: new Date(d).toLocaleDateString("es-MX", {
      weekday: "long",
      day: "2-digit",
      month: "short",
    }),
    min: Math.round(tmin[k]),
    max: Math.round(tmax[k]),
    pop: popMax?.[k] != null ? popMax[k] / 100 : undefined,
    iconName: iconFromPopPercent(popMax?.[k] ?? 0),
  }));

  const sunrise = j?.daily?.sunrise?.[0]
    ? new Date(j.daily.sunrise[0]).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : undefined;

  const sunset = j?.daily?.sunset?.[0]
    ? new Date(j.daily.sunset[0]).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : undefined;

  const uv = j?.daily?.uv_index_max?.[0];

  const popTodayAvg = today.length
    ? today.reduce((sum: number, x) => sum + (x.pop ?? 0), 0) / today.length
    : 0;

  return { today, tomorrow, daily, meta: { uv, popTodayAvg, sunrise, sunset } };
}

/** ===============================================================
 *  FALLBACK — OpenWeather 5‑day / 3‑hour
 * =============================================================== */
export async function fetchForecast5ByCoords(lat: number, lon: number) {
  if (!API) throw new Error("Falta API key de OpenWeather");

  const url = `${BASE}/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API}&units=metric&lang=es`;
  console.log("[OW] Forecast5 URL:", url);

  const r = await fetch(url);
  console.log("[OW] Forecast5 status:", r.status);

  if (!r.ok) throw new Error("Forecast 5 días falló");

  const j: OWForecast5 = await r.json();

  // Agrupar por día y resumir min/max; icono aproximado al de la muestra media
  const byDay: Record<string, OWForecastItem[]> = {};
  for (const it of j.list ?? []) {
    const key = new Date(it.dt * 1000).toISOString().slice(0, 10);
    (byDay[key] ??= []).push(it as OWForecastItem);
  }

  const days = (Object.entries(byDay) as Array<[string, OWForecastItem[]]>)
    .slice(0, 5)
    .map(([key, arr]: [string, OWForecastItem[]]) => {
      const min = Math.round(Math.min(...arr.map((x) => x.main.temp_min)));
      const max = Math.round(Math.max(...arr.map((x) => x.main.temp_max)));
      const icon = arr[Math.floor(arr.length / 2)]?.weather?.[0]?.icon;

      const date = new Date(key);
      const dayLabel = date.toLocaleDateString("es-MX", {
        weekday: "long",
        day: "2-digit",
        month: "short",
      });

      return { dayLabel, min, max, iconName: iconMap(icon) };
    });

  return days;
}