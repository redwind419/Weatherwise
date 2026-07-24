import axios from "axios";

export const DEFAULT_WEATHER_LOCATION = {
  lat: 34.0522,
  lon: -118.2437,
  city: "Los Angeles",
};

const OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast";
const PAGASA_BULLETIN_URL = "https://www.pagasa.dost.gov.ph/";

const WEATHER_ALERT_THRESHOLDS = {
  windspeed: 40,
  windgusts: 70,
  precipitation: 10,
  pressure: 1000,
};

const WEATHER_CODE_MAP = {
  0: { main: "Clear", description: "Clear sky" },
  1: { main: "Clouds", description: "Mainly clear" },
  2: { main: "Clouds", description: "Partly cloudy" },
  3: { main: "Clouds", description: "Overcast" },
  45: { main: "Mist", description: "Fog" },
  48: { main: "Mist", description: "Depositing rime fog" },
  51: { main: "Drizzle", description: "Light drizzle" },
  53: { main: "Drizzle", description: "Moderate drizzle" },
  55: { main: "Drizzle", description: "Dense drizzle" },
  56: { main: "Snow", description: "Freezing drizzle" },
  57: { main: "Snow", description: "Freezing drizzle" },
  61: { main: "Rain", description: "Slight rain" },
  63: { main: "Rain", description: "Moderate rain" },
  65: { main: "Rain", description: "Heavy rain" },
  66: { main: "Snow", description: "Freezing rain" },
  67: { main: "Snow", description: "Heavy freezing rain" },
  71: { main: "Snow", description: "Slight snow fall" },
  73: { main: "Snow", description: "Moderate snow fall" },
  75: { main: "Snow", description: "Heavy snow fall" },
  77: { main: "Snow", description: "Snow grains" },
  80: { main: "Rain", description: "Slight rain showers" },
  81: { main: "Rain", description: "Moderate rain showers" },
  82: { main: "Rain", description: "Violent rain showers" },
  85: { main: "Snow", description: "Slight snow showers" },
  86: { main: "Snow", description: "Heavy snow showers" },
  95: { main: "Thunderstorm", description: "Thunderstorm" },
  96: { main: "Thunderstorm", description: "Thunderstorm with slight hail" },
  99: { main: "Thunderstorm", description: "Thunderstorm with heavy hail" },
};

export const getWeatherCodeInfo = (code) => WEATHER_CODE_MAP[code] || { main: "Clouds", description: "Cloudy" };

export const WEATHER_ICON_MAP = {
  Clear: "sunny-outline",
  Clouds: "cloud-outline",
  Rain: "rainy-outline",
  Drizzle: "rainy-outline",
  Thunderstorm: "thunderstorm-outline",
  Snow: "snow-outline",
  Mist: "cloudy-outline",
  Haze: "cloudy-outline",
  Fog: "cloudy-outline",
  Smoke: "cloudy-outline",
  Dust: "cloudy-outline",
  Sand: "cloudy-outline",
  Ash: "cloudy-outline",
  Squall: "cloud-outline",
  Tornado: "thunderstorm-outline",
};

const parseHourMinute = (isoTime) => {
  const timeParts = (isoTime || "").split("T");
  const localTime = timeParts[1] || "";
  const [hourString, minuteString] = localTime.split(":");
  const hour = Number(hourString);
  const minute = minuteString || "00";
  return {
    hour: Number.isNaN(hour) ? null : hour,
    minute,
  };
};

const isNightHour = (hour) => hour === null ? false : hour >= 18 || hour < 6;

export const formatWeatherTime = (isoTime, timeZone = null) => {
  const parsedDate = isoTime ? new Date(isoTime) : new Date();
  if (Number.isNaN(parsedDate.getTime())) {
    return isoTime || "";
  }

  const options = {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  };

  if (timeZone) {
    return new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(parsedDate);
  }

  return new Intl.DateTimeFormat("en-US", options).format(parsedDate);
};

export const getWeatherAlerts = (data = {}) => {
  const hourly = data.hourly || {};
  const currentWeather = data.current_weather || {};
  const values = {
    windspeed: [currentWeather.windspeed, ...(hourly.windspeed_10m || [])],
    windgusts: [currentWeather.windgust ?? 0, ...(hourly.windgusts_10m || [])],
    precipitation: [currentWeather.precipitation ?? hourly.precipitation?.[0] ?? 0, ...(hourly.precipitation || [])],
    pressure: [currentWeather.pressure ?? hourly.pressure_msl?.[0] ?? 0, ...(hourly.pressure_msl || [])],
  };

  const alerts = [];

  if (values.windspeed.some((value) => Number(value) >= WEATHER_ALERT_THRESHOLDS.windspeed)) {
    alerts.push({
      type: "wind",
      severity: "high",
      title: "High wind alert",
      message: "Strong winds are expected. Secure loose items and avoid unnecessary travel.",
    });
  }

  if (values.windgusts.some((value) => Number(value) >= WEATHER_ALERT_THRESHOLDS.windgusts)) {
    alerts.push({
      type: "wind",
      severity: "severe",
      title: "Severe wind gusts",
      message: "Dangerous gusts may cause disruption. Stay indoors if possible.",
    });
  }

  if (values.precipitation.some((value) => Number(value) >= WEATHER_ALERT_THRESHOLDS.precipitation)) {
    alerts.push({
      type: "rain",
      severity: "high",
      title: "Heavy rainfall warning",
      message: "Heavy rain is likely. Prepare for pooling water and reduced visibility.",
    });
  }

  if (values.pressure.some((value) => Number(value) <= WEATHER_ALERT_THRESHOLDS.pressure)) {
    alerts.push({
      type: "pressure",
      severity: "moderate",
      title: "Low-pressure alert",
      message: "Pressure is falling. Conditions may become unstable and stormy.",
    });
  }

  return alerts;
};

export const getWeatherSummary = ({ main, description, temp, alerts = [] }) => {
  const base = `The weather is ${description?.toLowerCase() || "fair"} with a ${temp}°C temperature.`;
  if (!alerts.length) {
    return base;
  }

  const warning = alerts[0].message.toLowerCase();
  return `${base} ${warning} Strong conditions are expected, so prepare for changing weather.`;
};

export const getWeatherIconName = (main, description, isoTime = null) => {
  if (!main) {
    return "cloud-outline";
  }

  const normalized = main.trim();
  const parsed = parseHourMinute(isoTime);
  const nighttime = isNightHour(parsed.hour);

  if (normalized === "Clear") {
    return nighttime ? "moon-outline" : "sunny-outline";
  }

  if (normalized === "Clouds") {
    return nighttime ? "cloudy-night-outline" : "cloud-outline";
  }

  if (WEATHER_ICON_MAP[normalized]) {
    return WEATHER_ICON_MAP[normalized];
  }

  if (description?.toLowerCase().includes("cloud")) {
    return nighttime ? "cloudy-night-outline" : "cloud-outline";
  }

  return nighttime ? "moon-outline" : "cloud-outline";
};

export const buildHourlyForecast = (hourly = {}, currentTimeIso = null, count = 8, timeZone = null) => {
  const times = hourly.time || [];
  const temps = hourly.temperature_2m || [];
  const codes = hourly.weathercode || [];

  const findStartIndex = () => {
    const currentMinutes = (() => {
      const parsed = parseHourMinute(currentTimeIso);
      if (parsed.hour !== null && parsed.minute) {
        return parsed.hour * 60 + Number(parsed.minute);
      }
      const now = new Date();
      return now.getHours() * 60 + now.getMinutes();
    })();

    const index = times.findIndex((time) => {
      const parsed = parseHourMinute(time);
      if (parsed.hour === null || !parsed.minute) return false;
      return parsed.hour * 60 + Number(parsed.minute) >= currentMinutes;
    });

    return index >= 0 ? index : 0;
  };

  const startIndex = findStartIndex();
  const fallbackTime = times[startIndex] || currentTimeIso || "";

  return Array.from({ length: count }, (_, index) => {
    const dataIndex = startIndex + index;
    const safeIndex = Math.min(dataIndex, Math.max(times.length - 1, 0));
    const rawTime = times[safeIndex] || fallbackTime;
    const parsed = parseHourMinute(rawTime);
    const hour = ((parsed.hour ?? 0) + Math.max(0, dataIndex - safeIndex)) % 24;
    const minute = parsed.minute || "00";
    const timeLabel = index === 0 ? "Now" : formatWeatherTime(rawTime, timeZone).replace(/\s/g, " ");
    const weatherCodeInfo = getWeatherCodeInfo(codes[safeIndex]);

    return {
      time: timeLabel,
      temp: Math.round(temps[safeIndex] ?? 0),
      icon: getWeatherIconName(weatherCodeInfo.main, weatherCodeInfo.description, rawTime),
    };
  });
};

export const buildDailyForecast = (daily = {}, timeZone = null, count = 7) => {
  const times = daily.time || [];
  const maxTemps = daily.temperature_2m_max || [];
  const minTemps = daily.temperature_2m_min || [];
  const codes = daily.weathercode || [];
  const rainChances = daily.precipitation_probability_max || [];
  const sunrises = daily.sunrise || [];
  const sunsets = daily.sunset || [];

  return times.slice(0, count).map((dateIso, index) => {
    const date = new Date(dateIso);
    const weekday = date.toLocaleDateString("en-US", { weekday: "short", timeZone });
    const weatherCodeInfo = getWeatherCodeInfo(codes[index]);

    return {
      day: weekday,
      icon: getWeatherIconName(weatherCodeInfo.main, weatherCodeInfo.description, dateIso),
      high: Math.round(maxTemps[index] ?? 0),
      low: Math.round(minTemps[index] ?? 0),
      rainChance: Math.round(rainChances[index] ?? 0),
      sunrise: sunrises[index] ? formatWeatherTime(sunrises[index], timeZone) : "-",
      sunset: sunsets[index] ? formatWeatherTime(sunsets[index], timeZone) : "-",
    };
  });
};

export const fetchWeatherForLocation = async ({ lat, lon }) => {
  const response = await axios.get(OPEN_METEO_URL, {
    params: {
      latitude: lat,
      longitude: lon,
      current_weather: true,
      hourly: "temperature_2m,apparent_temperature,weathercode,windspeed_10m,windgusts_10m,precipitation,pressure_msl,relativehumidity_2m,visibility,uv_index",
      daily: "weathercode,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max",
      timezone: "auto",
    },
  });

  return response.data;
};

export const fetchCityCoordinates = async (cityName) => {
  try {
    const response = await axios.get("https://geocoding-api.open-meteo.com/v1/search", {
      params: {
        name: cityName,
        count: 1,
        language: "en",
        format: "json",
      },
    });

    const place = response?.data?.results?.[0];
    if (!place || !place.latitude || !place.longitude) {
      return null;
    }

    return {
      latitude: place.latitude,
      longitude: place.longitude,
      name: place.name,
      country: place.country,
      timezone: place.timezone,
    };
  } catch (error) {
    console.warn("City geocoding failed:", error.message);
    return null;
  }
};

export const fetchWeatherContextForCity = async (cityName) => {
  const location = await fetchCityCoordinates(cityName);
  if (!location) {
    return null;
  }

  const data = await fetchWeatherForLocation({ lat: location.latitude, lon: location.longitude });
  const current = data?.current_weather || {};
  const weatherCodeInfo = getWeatherCodeInfo(current.weathercode);
  const temp = Math.round(current.temperature ?? 0);
  const description = weatherCodeInfo.description || "Weather data unavailable";
  const alerts = getWeatherAlerts(data).map((alert) => alert.title);
  const advisory = await fetchPAGASATyphoonBulletin(location.name);

  return {
    city: location.name,
    temp,
    description,
    alerts,
    advisory,
    main: weatherCodeInfo.main,
    time: current.time || null,
    timezone: data.timezone || location.timezone || null,
    latitude: location.latitude,
    longitude: location.longitude,
  };
};

export const fetchPAGASATyphoonBulletin = async (city = "") => {
  try {
    const response = await axios.get(PAGASA_BULLETIN_URL, { timeout: 10000 });
    const html = response?.data || "";
    const lowerText = html.toLowerCase();
    const hasCycloneSignal = lowerText.includes("typhoon") || lowerText.includes("tropical cyclone") || lowerText.includes("signal");

    if (!hasCycloneSignal) {
      return null;
    }

    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    const title = titleMatch?.[1] || "PAGASA tropical cyclone advisory";

    return {
      title,
      summary: city
        ? `PAGASA may be tracking cyclone conditions that could affect ${city}. Review the official bulletin for the latest advisories.`
        : "PAGASA has published cyclone-related updates. Review the official bulletin for the most recent advisories.",
      url: PAGASA_BULLETIN_URL,
    };
  } catch (error) {
    console.warn("PAGASA bulletin unavailable:", error.message);
    return null;
  }
};
