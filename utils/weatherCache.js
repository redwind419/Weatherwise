import AsyncStorage from "@react-native-async-storage/async-storage";

const WEATHER_CACHE_KEY = "weatherwise_weather_cache_v1";
const LAST_CURRENT_LOCATION_KEY = "weatherwise_last_current_location_v1";
const MAX_ENTRIES = 20;

const cacheKeyFor = ({ lat, lon }) => `${Number(lat).toFixed(3)},${Number(lon).toFixed(3)}`;

export async function getCachedWeather(location) {
  try {
    const raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
    const cache = raw ? JSON.parse(raw) : {};
    return cache[cacheKeyFor(location)] || null;
  } catch (error) {
    console.warn("Unable to read weather cache:", error);
    return null;
  }
}

export async function cacheWeather(location, entry) {
  try {
    const raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
    const cache = raw ? JSON.parse(raw) : {};
    cache[cacheKeyFor(location)] = { ...entry, cachedAt: new Date().toISOString() };

    const keys = Object.keys(cache)
      .sort((a, b) => new Date(cache[b].cachedAt) - new Date(cache[a].cachedAt));
    keys.slice(MAX_ENTRIES).forEach((key) => delete cache[key]);

    await AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(cache));
  } catch (error) {
    console.warn("Unable to save weather cache:", error);
  }
}

export async function saveLastCurrentLocation(location) {
  try {
    await AsyncStorage.setItem(LAST_CURRENT_LOCATION_KEY, JSON.stringify(location));
  } catch (error) {
    console.warn("Unable to save current location:", error);
  }
}

export async function getLastCurrentLocation() {
  try {
    const raw = await AsyncStorage.getItem(LAST_CURRENT_LOCATION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.warn("Unable to read last current location:", error);
    return null;
  }
}
