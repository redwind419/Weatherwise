import { NativeModules, Platform } from "react-native";

const widgetValue = (value, fallback = "--") => value === undefined || value === null || value === "" ? fallback : String(value);

// The native provider stores this snapshot in SharedPreferences. It never makes
// network requests, so the home-screen widget remains useful while offline.
export const updateWeatherWidget = async (snapshot = {}) => {
  if (Platform.OS !== "android" || !NativeModules.WeatherWidget) return false;

  const primaryRecommendation = snapshot.recommendations?.[0];
  try {
    await NativeModules.WeatherWidget.update({
      city: widgetValue(snapshot.weather?.city, "WeatherWise"),
      temperature: widgetValue(snapshot.weather?.temp),
      condition: widgetValue(snapshot.weather?.description, "Weather unavailable"),
      feelsLike: widgetValue(snapshot.weatherDetails?.feelsLike),
      rainProbability: widgetValue(snapshot.weatherDetails?.rainChance),
      recommendation: widgetValue(primaryRecommendation?.title, "No active weather recommendation"),
    });
    return true;
  } catch (error) {
    console.warn("Unable to update weather widget:", error);
    return false;
  }
};
