import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ImageBackground, Platform, ScrollView, Alert, Modal } from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from "expo-blur";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { auth } from "../../utils/firebaseConfig";
import { WEATHER_BACKGROUNDS, WEATHER_COLORS } from "../../utils/weatherData";
import {
  fetchWeatherForLocation,
  buildHourlyForecast,
  buildDailyForecast,
  getWeatherIconName,
  getWeatherCodeInfo,
  DEFAULT_WEATHER_LOCATION,
  getWeatherAlerts,
  getWeatherSummary,
  fetchPAGASATyphoonBulletin,
  formatWeatherTime,
} from "../../utils/weatherApi";
import { cacheWeather, getCachedWeather, getLastCurrentLocation, saveLastCurrentLocation } from "../../utils/weatherCache";



const DEFAULT_WEATHER = {
  main: "Clear",
  temp: "-",
  city: "Locating you…",
  description: "Getting your local weather",
  icon: "sunny-outline",
};

const DEFAULT_HOURLY = [
  { time: "Now", temp: 28, icon: "sunny-outline" },
  { time: "1 PM", temp: 29, icon: "sunny-outline" },
  { time: "2 PM", temp: 30, icon: "sunny-outline" },
  { time: "3 PM", temp: 29, icon: "cloud-outline" },
  { time: "4 PM", temp: 27, icon: "rainy-outline" },
  { time: "5 PM", temp: 25, icon: "rainy-outline" },
  { time: "6 PM", temp: 23, icon: "cloud-outline" },
  { time: "7 PM", temp: 22, icon: "cloud-outline" },
];

const PRESET_LOCATIONS = [
  { name: "Chicago", lat: 41.8781, lon: -87.6298, countryCode: "US", countryName: "United States" },
  { name: "London", lat: 51.5074, lon: -0.1278, countryCode: "GB", countryName: "United Kingdom" },
  { name: "Los Angeles", lat: 34.0522, lon: -118.2437, countryCode: "US", countryName: "United States" },
  { name: "New York", lat: 40.7128, lon: -74.0060, countryCode: "US", countryName: "United States" },
  { name: "Tokyo", lat: 35.6762, lon: 139.6503, countryCode: "JP", countryName: "Japan" },
  { name: "Manila", lat: 14.5995, lon: 120.9842, countryCode: "PH", countryName: "Philippines" },
  { name: "Singapore", lat: 1.3521, lon: 103.8198, countryCode: "SG", countryName: "Singapore" },
  { name: "Sydney", lat: -33.8688, lon: 151.2093, countryCode: "AU", countryName: "Australia" },
  { name: "Dubai", lat: 25.2048, lon: 55.2708, countryCode: "AE", countryName: "United Arab Emirates" },
  { name: "Toronto", lat: 43.6532, lon: -79.3832, countryCode: "CA", countryName: "Canada" },
];

export default function WeatherHome() {
  const [weather, setWeather] = useState({ ...DEFAULT_WEATHER, time: "" });
  const [hourlyForecast, setHourlyForecast] = useState(DEFAULT_HOURLY);
  const [activeTab, setActiveTab] = useState("current");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedLocationIndex, setSelectedLocationIndex] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [assistantSummary, setAssistantSummary] = useState("");
  const [typhoonAdvisory, setTyphoonAdvisory] = useState(null);
  const [dailyForecast, setDailyForecast] = useState([]);
  const [weatherDetails, setWeatherDetails] = useState({
    feelsLike: "-",
    humidity: "-",
    windSpeed: "-",
    windGust: "-",
    rainChance: "-",
    sunrise: "-",
    sunset: "-",
    visibility: "-",
  });
  const [showCityMenu, setShowCityMenu] = useState(false);
  const [timeZone, setTimeZone] = useState(null);
  const [clockText, setClockText] = useState("");
  const [showAiSignInPrompt, setShowAiSignInPrompt] = useState(false);
  const [locationInfo, setLocationInfo] = useState({ city: DEFAULT_WEATHER.city, countryCode: "US", countryName: "United States" });
  const router = useRouter();

  const bgImage = WEATHER_BACKGROUNDS[weather?.main] ?? WEATHER_BACKGROUNDS.Default;
  const accentColor = WEATHER_COLORS[weather?.main] ?? WEATHER_COLORS.Default;

  const applyWeatherSnapshot = (snapshot) => {
    setWeather(snapshot.weather);
    setTimeZone(snapshot.timeZone);
    setLocationInfo(snapshot.locationInfo);
    setClockText(formatWeatherTime(null, snapshot.timeZone));
    setHourlyForecast(snapshot.hourlyForecast);
    setDailyForecast(snapshot.dailyForecast);
    setWeatherDetails(snapshot.weatherDetails);
    setAlerts(snapshot.alerts);
    setAssistantSummary(snapshot.assistantSummary);
    setTyphoonAdvisory(snapshot.typhoonAdvisory);
  };

  const loadWeather = async (location, cityLabel, timeZone = null, locationMeta = null, { silent = false, keepVisible = false } = {}) => {
    if (!silent && !keepVisible) {
      setLoading(true);
      setError("");
    }

    // Show the last successful result first. This makes known cities instant and
    // keeps their forecast available when the device has no connection.
    const cached = await getCachedWeather(location);
    if (cached && !silent) {
      applyWeatherSnapshot(cached);
      setLoading(false);
    }

    try {
      const data = await fetchWeatherForLocation(location);
      const current = data?.current_weather || {};
      const weatherCodeInfo = getWeatherCodeInfo(current.weathercode);
      const main = weatherCodeInfo.main || DEFAULT_WEATHER.main;
      const description = weatherCodeInfo.description || DEFAULT_WEATHER.description;
      const icon = getWeatherIconName(main, description, current.time);
      const temp = Math.round(current.temperature ?? DEFAULT_WEATHER.temp);
      const resolvedTimeZone = timeZone || data?.timezone || null;
      const time = formatWeatherTime(current.time, resolvedTimeZone);
      const alertItems = getWeatherAlerts(data);
      const advisory = silent ? null : await fetchPAGASATyphoonBulletin(cityLabel);
      const hourly = data.hourly || {};
      const daily = data.daily || {};
      const currentIndex = Math.max((hourly.time || []).findIndex((t) => t === current.time), 0);
      const apparent = hourly.apparent_temperature?.[currentIndex] ?? current.temperature;
      const humidity = hourly.relativehumidity_2m?.[currentIndex] ?? null;
      const visibility = hourly.visibility?.[currentIndex] ?? null;
      const windGust = current.windgust ?? hourly.windgusts_10m?.[currentIndex] ?? 0;
      const windSpeed = current.windspeed ?? hourly.windspeed_10m?.[currentIndex] ?? 0;
      const rainChance = daily.precipitation_probability_max?.[0] ?? 0;
      const sunrise = daily.sunrise?.[0] ? formatWeatherTime(daily.sunrise[0], resolvedTimeZone) : "-";
      const sunset = daily.sunset?.[0] ? formatWeatherTime(daily.sunset[0], resolvedTimeZone) : "-";
      const snapshot = {
        weather: {
        main,
        temp,
        city: cityLabel,
        description,
        icon,
        time,
        },
        timeZone: resolvedTimeZone,
        locationInfo: locationMeta || { city: cityLabel, countryCode: "US", countryName: "United States" },
        hourlyForecast: buildHourlyForecast(data.hourly || {}, current.time, 8, resolvedTimeZone),
        dailyForecast: buildDailyForecast(data.daily || {}, resolvedTimeZone, 7),
        weatherDetails: {
        feelsLike: apparent != null ? Math.round(apparent) : "-",
        humidity: humidity != null ? Math.round(humidity) : "-",
        windSpeed: windSpeed != null ? Math.round(windSpeed) : "-",
        windGust: windGust != null ? Math.round(windGust) : "-",
        rainChance: rainChance != null ? Math.round(rainChance) : "-",
        sunrise,
        sunset,
        visibility: visibility != null ? Math.round(visibility) : "-",
        },
        alerts: alertItems,
        assistantSummary: getWeatherSummary({ main, description, temp, alerts: alertItems }),
        typhoonAdvisory: advisory,
      };
      await cacheWeather(location, snapshot);
      if (!silent) {
        applyWeatherSnapshot(snapshot);
      }

      if (!silent && alertItems.length) {
        Alert.alert("Weather alert", alertItems[0].message);
      }
      return true;
    } catch (err) {
      console.error("Weather fetch failed:", err);
      if (cached) {
        return false;
      }
      if (!silent) {
        setError("Offline and no saved weather is available for this location.");
        setWeather(DEFAULT_WEATHER);
        setHourlyForecast(DEFAULT_HOURLY);
        setDailyForecast([]);
        setWeatherDetails({
          feelsLike: "-", humidity: "-", windSpeed: "-", windGust: "-",
          rainChance: "-", sunrise: "-", sunset: "-", visibility: "-",
        });
        setAlerts([]);
        setAssistantSummary("");
        setTyphoonAdvisory(null);
        setTimeZone(null);
        setClockText("");
      }
      return false;
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const prefetchPresetLocations = async () => {
    await Promise.allSettled(PRESET_LOCATIONS.map((location) => loadWeather(
      { lat: location.lat, lon: location.lon },
      location.name,
      null,
      { city: location.name, countryCode: location.countryCode, countryName: location.countryName },
      { silent: true }
    )));
  };

  const loadCurrentLocation = async () => {
    setSelectedLocationIndex(null);
    setShowCityMenu(false);
    const lastLocation = await getLastCurrentLocation();
    let weatherLocation = lastLocation?.coordinates || DEFAULT_WEATHER_LOCATION;
    let cityLabel = lastLocation?.city || DEFAULT_WEATHER_LOCATION.city;
    let locationMeta = lastLocation?.locationMeta || { city: cityLabel, countryCode: "US", countryName: "United States" };
    let restoredSavedWeather = false;

    // Restore the last known local forecast before asking the device for a
    // fresh position. GPS can take several seconds after returning from the
    // profile page or after logout, so this prevents the LA placeholder from
    // briefly appearing in between.
    if (lastLocation?.coordinates) {
      const cached = await getCachedWeather(lastLocation.coordinates);
      if (cached) {
        applyWeatherSnapshot(cached);
        setLoading(false);
        restoredSavedWeather = true;
      }
    }

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        // A last-known position is usually available immediately; the fresh GPS
        // reading below then updates it when the device can obtain one.
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (position?.coords) {
          weatherLocation = {
            lat: position.coords.latitude,
            lon: position.coords.longitude,
          };

          try {
            const reverse = await Location.reverseGeocodeAsync({
              latitude: weatherLocation.lat,
              longitude: weatherLocation.lon,
            });
            if (reverse?.[0]) {
              const place = reverse[0];
              const locality = [place.city, place.district, place.street].find(
                (value) => typeof value === "string" && value.trim()
              );
              const area = [place.subregion, place.region, place.country].find(
                (value) => typeof value === "string" && value.trim() && value !== locality
              );
              cityLabel = locality
                ? area ? `${locality}, ${area}` : locality
                : area || `Location ${weatherLocation.lat.toFixed(3)}, ${weatherLocation.lon.toFixed(3)}`;
              locationMeta = {
                city: cityLabel,
                countryCode: (place.isoCountryCode || place.countryCode || "US").toUpperCase(),
                countryName: place.country || place.region || "Current location",
              };
            } else {
              cityLabel = `Location ${weatherLocation.lat.toFixed(3)}, ${weatherLocation.lon.toFixed(3)}`;
              locationMeta = { city: cityLabel, countryCode: "", countryName: "Current location" };
            }
          } catch (reverseError) {
            console.warn("Reverse geocode failed:", reverseError);
            cityLabel = lastLocation?.city || `Location ${weatherLocation.lat.toFixed(3)}, ${weatherLocation.lon.toFixed(3)}`;
          }
          await saveLastCurrentLocation({ coordinates: weatherLocation, city: cityLabel, locationMeta });
        }
      } else {
        setError(lastLocation ? "Location permission denied. Showing saved location." : "Location permission denied. Showing default weather.");
      }
    } catch (locationError) {
      console.warn("Location fetch failed:", locationError);
      setError(lastLocation ? "Unable to refresh location. Showing saved location." : "Unable to get device location. Showing default weather.");
    }

    return loadWeather(weatherLocation, cityLabel, null, locationMeta, {
      keepVisible: restoredSavedWeather,
    });
  };

  const loadPresetLocation = async (index) => {
    const location = PRESET_LOCATIONS[index];
    setSelectedLocationIndex(index);
    setShowCityMenu(false);
    await loadWeather(
      { lat: location.lat, lon: location.lon },
      location.name,
      null,
      { city: location.name, countryCode: location.countryCode, countryName: location.countryName }
    );
  };

  useEffect(() => {
    let active = true;
    const initialiseWeather = async () => {
      const hasConnection = await loadCurrentLocation();
      if (active && hasConnection) {
        await prefetchPresetLocations();
      }
    };
    initialiseWeather();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!timeZone) {
      return;
    }

    const updateClock = () => setClockText(formatWeatherTime(null, timeZone));
    updateClock();
    const intervalId = setInterval(updateClock, 1000);

    return () => clearInterval(intervalId);
  }, [timeZone]);

  const handleManualNext = () => {
    const nextIndex = selectedLocationIndex === null ? 0 : (selectedLocationIndex + 1) % PRESET_LOCATIONS.length;
    loadPresetLocation(nextIndex);
  };

  const handleSettings = () => {
    router.push("/settings");
  };

  const handleAICompanion = () => {
    if (!auth.currentUser) {
      setShowAiSignInPrompt(true);
      return;
    }

    const weatherContext = {
      city: weather.city,
      temp: weather.temp,
      description: weather.description,
      main: weather.main,
      time: weather.time,
      alerts: alerts.map((alert) => alert.title),
      advisory: typhoonAdvisory?.summary || null,
    };

    router.push({
      pathname: "/ai",
      params: {
        weatherContext: JSON.stringify(weatherContext),
      },
    });
  };

  const handleEmergency = () => {
    router.push({
      pathname: "/emergency",
      params: {
        city: locationInfo.city || weather.city,
        countryCode: locationInfo.countryCode || "US",
        countryName: locationInfo.countryName || "United States",
        reason: typhoonAdvisory ? "typhoon" : "weather",
        phoneNumber: "911",
      },
    });
  };

  const setTab = (tab) => setActiveTab(tab);

  const backgroundSource = bgImage || WEATHER_BACKGROUNDS.Default;
  const selectedCityLabel = selectedLocationIndex === null ? "Current location" : PRESET_LOCATIONS[selectedLocationIndex]?.name || "Choose a city";

  return (
    <ImageBackground
      source={backgroundSource}
      style={styles.container}
      resizeMode={Platform.OS === "web" ? "cover" : "cover"}
    >
      <View style={styles.overlay} />
      <View style={styles.header}>
        <View>
          <Text style={styles.headerEyebrow}>WEATHERWISE</Text>
          <Text style={styles.headerTitle}>Weather</Text>
        </View>
        <TouchableOpacity accessibilityLabel="Open settings" style={styles.settingsIcon} onPress={handleSettings}>
          <Ionicons name="settings-outline" size={21} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.pageScroll} contentContainerStyle={styles.pageScrollContent} showsVerticalScrollIndicator={false}>
        <BlurView intensity={34} tint="dark" style={styles.weatherCard}>
          <View style={styles.segmentedControl}>
            <TouchableOpacity
              onPress={() => setTab("current")}
              style={[styles.segment, activeTab === "current" && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, activeTab === "current" && styles.segmentTextActive]}>Now</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTab("forecast")}
              style={[styles.segment, activeTab === "forecast" && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, activeTab === "forecast" && styles.segmentTextActive]}>Forecast</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.cityListContainer}>
            <TouchableOpacity style={styles.pickerContainer} onPress={() => setShowCityMenu((value) => !value)}>
              <Ionicons name="location-outline" size={18} color="rgba(255,255,255,0.85)" />
              <Text style={styles.pickerText}>{selectedCityLabel}</Text>
              <Ionicons name={showCityMenu ? "chevron-up" : "chevron-down"} size={18} color="#fff" />
            </TouchableOpacity>
            {showCityMenu ? (
              <View style={styles.cityMenu}>
                <ScrollView style={styles.cityMenuScroll} nestedScrollEnabled>
                  <TouchableOpacity style={styles.cityMenuItem} onPress={() => loadCurrentLocation()}>
                    <Text style={styles.cityMenuText}>Current location</Text>
                  </TouchableOpacity>
                  {PRESET_LOCATIONS.map((location, index) => (
                    <TouchableOpacity key={location.name} style={styles.cityMenuItem} onPress={() => loadPresetLocation(index)}>
                      <Text style={styles.cityMenuText}>{location.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </View>

          {activeTab === "current" ? (
            <View style={styles.currentContent}>
              <Text style={styles.city}>{weather.city}</Text>
              <Text style={styles.localTime}>{clockText || weather.time || ""}</Text>
              <Ionicons name={weather.icon} size={124} color={accentColor} style={styles.weatherIcon} />
              <Text style={styles.temp}>{weather.temp}°C</Text>
              <Text style={styles.description}>{loading ? "Loading latest weather..." : error || weather.description}</Text>
              {alerts.length > 0 && (
                <View style={styles.alertBox}>
                  <Text style={styles.alertTitle}>Weather Alerts</Text>
                  {alerts.map((alert) => (
                    <Text key={`${alert.type}-${alert.title}`} style={styles.alertText}>• {alert.title}</Text>
                  ))}
                </View>
              )}
              {typhoonAdvisory && (
                <View style={styles.advisoryBox}>
                  <Text style={styles.alertTitle}>PAGASA Advisory</Text>
                  <Text style={styles.alertText}>{typhoonAdvisory.summary}</Text>
                </View>
              )}
              <View style={styles.detailsGrid}>
                <View style={styles.detailCard}>
                  <Ionicons name="thermometer-outline" size={19} color={accentColor} />
                  <View style={styles.detailTextGroup}><Text style={styles.detailLabel}>Feels like</Text><Text style={styles.detailValue}>{weatherDetails.feelsLike}°C</Text></View>
                </View>
                <View style={styles.detailCard}>
                  <Ionicons name="water-outline" size={19} color={accentColor} />
                  <View style={styles.detailTextGroup}><Text style={styles.detailLabel}>Humidity</Text><Text style={styles.detailValue}>{weatherDetails.humidity}%</Text></View>
                </View>
                <View style={styles.detailCard}>
                  <Ionicons name="speedometer-outline" size={19} color={accentColor} />
                  <View style={styles.detailTextGroup}><Text style={styles.detailLabel}>Wind</Text><Text style={styles.detailValue}>{weatherDetails.windSpeed} km/h</Text></View>
                </View>
                <View style={styles.detailCard}>
                  <Ionicons name="cloudy-outline" size={19} color={accentColor} />
                  <View style={styles.detailTextGroup}><Text style={styles.detailLabel}>Wind gust</Text><Text style={styles.detailValue}>{weatherDetails.windGust} km/h</Text></View>
                </View>
                <View style={styles.detailCard}>
                  <Ionicons name="rainy-outline" size={19} color={accentColor} />
                  <View style={styles.detailTextGroup}><Text style={styles.detailLabel}>Rain chance</Text><Text style={styles.detailValue}>{weatherDetails.rainChance}%</Text></View>
                </View>
                <View style={styles.detailCard}>
                  <Ionicons name="eye-outline" size={19} color={accentColor} />
                  <View style={styles.detailTextGroup}><Text style={styles.detailLabel}>Visibility</Text><Text style={styles.detailValue}>{weatherDetails.visibility} m</Text></View>
                </View>
                <View style={styles.detailCard}>
                  <Ionicons name="sunny-outline" size={19} color={accentColor} />
                  <View style={styles.detailTextGroup}><Text style={styles.detailLabel}>Sunrise</Text><Text style={styles.detailValue}>{weatherDetails.sunrise}</Text></View>
                </View>
                <View style={styles.detailCard}>
                  <Ionicons name="moon-outline" size={19} color={accentColor} />
                  <View style={styles.detailTextGroup}><Text style={styles.detailLabel}>Sunset</Text><Text style={styles.detailValue}>{weatherDetails.sunset}</Text></View>
                </View>
              </View>
              {assistantSummary ? (
                <View style={styles.summaryBox}>
                  <Text style={styles.alertTitle}>AI Weather Assistant</Text>
                  <Text style={styles.alertText}>{assistantSummary}</Text>
                </View>
              ) : null}
            </View>
          ) : (
            <View style={styles.hourlyContent}>
              <View style={styles.hourlyContainer}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.hourlyScroll}
                >
                  {hourlyForecast.map((item) => (
                    <View key={item.time} style={[styles.hourlyCard, { borderColor: accentColor }]}> 
                      <Text style={[styles.hourlyTime, { color: accentColor }]}>{item.time}</Text>
                      <Ionicons name={item.icon} size={32} color={accentColor} style={styles.hourlyIcon} />
                      <Text style={[styles.hourlyTemp, { color: accentColor }]}>{item.temp}°</Text>
                    </View>
                  ))}
                </ScrollView>
                <Text style={styles.hourlyHint}>Scroll to see more hours</Text>
              </View>
              {dailyForecast.length ? (
                <View style={styles.forecastCard}>
                  <Text style={styles.forecastTitle}>7-Day Forecast</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.forecastScroll}>
                    {dailyForecast.map((item) => (
                      <View key={item.day} style={[styles.forecastDayCard, { borderColor: accentColor }]}> 
                        <Text style={[styles.forecastDay, { color: accentColor }]}>{item.day}</Text>
                        <Ionicons name={item.icon} size={28} color={accentColor} style={styles.forecastIcon} />
                        <Text style={styles.forecastTemp}>{item.high}° / {item.low}°</Text>
                        <Text style={styles.forecastText}>Rain {item.rainChance}%</Text>
                        <Text style={styles.forecastText}>Sun {item.sunrise}</Text>
                        <Text style={styles.forecastText}>Set {item.sunset}</Text>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              ) : null}
            </View>
          )}
        </BlurView>
      </ScrollView>
      <View style={styles.bottomActionBar}>
        <TouchableOpacity style={styles.bottomAction} onPress={handleAICompanion}>
          <View style={styles.bottomActionIcon}><Ionicons name="chatbubbles-outline" size={21} color="#fff" /></View>
          <Text style={styles.bottomActionText}>AI Assistant</Text>
        </TouchableOpacity>
        <View style={styles.actionDivider} />
        <TouchableOpacity style={styles.bottomAction} onPress={handleEmergency}>
          <View style={[styles.bottomActionIcon, styles.emergencyActionIcon]}><Ionicons name="call-outline" size={21} color="#fff" /></View>
          <Text style={styles.bottomActionText}>Emergency</Text>
        </TouchableOpacity>
      </View>
      <Modal
        visible={showAiSignInPrompt}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAiSignInPrompt(false)}
      >
        <View style={styles.signInModalBackdrop}>
          <View style={styles.signInModalCard}>
            <Text style={styles.signInModalTitle}>Sign in required</Text>
            <Text style={styles.signInModalText}>
              The AI Weather Assistant is available only to registered users. Please sign in or create an account to continue.
            </Text>
            <View style={styles.signInModalActions}>
              <TouchableOpacity style={styles.signInModalCancel} onPress={() => setShowAiSignInPrompt(false)}>
                <Text style={styles.signInModalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.signInModalConfirm}
                onPress={() => {
                  setShowAiSignInPrompt(false);
                  router.push({ pathname: "/", params: { signIn: "true" } });
                }}
              >
                <Text style={styles.signInModalConfirmText}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(5, 13, 30, 0.38)",
  },
  header: {
    position: "absolute",
    top: Platform.OS === "web" ? 20 : 54,
    left: 20,
    right: 20,
    zIndex: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerEyebrow: { color: "rgba(255,255,255,0.72)", fontSize: 11, fontWeight: "800", letterSpacing: 1.6 },
  headerTitle: { color: "#fff", fontSize: 30, fontWeight: "800", letterSpacing: -0.8, marginTop: 2 },
  settingsIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.24)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  weatherCard: {
    backgroundColor: "rgba(13, 27, 52, 0.70)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    padding: 18,
    alignItems: "center",
    minWidth: 250,
    maxWidth: 720,
    width: "92%",
    alignSelf: "center",
    overflow: "hidden",
    shadowColor: "#020817",
    shadowOpacity: 0.28,
    shadowOffset: { width: 0, height: 16 },
    shadowRadius: 24,
    elevation: 10,
    minHeight: 0,
  },
  city: {
    fontSize: 32,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 4,
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.7)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 8,
  },
  weatherIcon: {
    marginVertical: 4,
  },
  temp: {
    fontSize: 68,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 4,
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.7)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 8,
  },
  description: {
    fontSize: 16,
    color: "#fff",
    marginBottom: 22,
    textTransform: "capitalize",
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.7)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 8,
  },
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#07A39F",
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 24,
    marginTop: 8,
    alignSelf: "center",
    opacity: 0.9,
  },
  refreshText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
    marginLeft: 8,
  },
  segmentedControl: {
    flexDirection: "row",
    width: "100%",
    padding: 4,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    marginBottom: 16,
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  segmentActive: {
    backgroundColor: "rgba(255,255,255,0.34)",
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: {
    color: "rgba(255,255,255,0.8)",
    fontWeight: "700",
    fontSize: 15,
  },
  segmentTextActive: {
    color: "#fff",
  },
  contentScrollView: {
    flex: 1,
    width: "100%",
    minHeight: 0,
  },
  contentScrollContent: {
    alignItems: "center",
    paddingBottom: 16,
    flexGrow: 1,
  },
  hourlyContent: {
    flex: 1,
    minHeight: 0,
    alignItems: "center",
    paddingBottom: 16,
  },
  hourlyContainer: {
    width: "100%",
    alignItems: "center",
  },
  hourlyScroll: {
    paddingVertical: 8,
  },
  hourlyCard: {
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginRight: 10,
    alignItems: "center",
    minWidth: 84,
    minHeight: 112,
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.20)",
  },
  hourlyTime: {
    fontWeight: "600",
    marginBottom: 6,
  },
  hourlyIcon: {
    marginBottom: 6,
  },
  hourlyTemp: {
    fontSize: 16,
    fontWeight: "700",
  },
  hourlyHint: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 12,
    marginTop: 12,
  },
  cityListContainer: {
    width: "100%",
    marginBottom: 16,
  },
  pickerContainer: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.24)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  pickerText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
    marginLeft: 9,
  },
  cityMenu: {
    marginTop: 8,
    borderRadius: 16,
    backgroundColor: "rgba(14, 28, 53, 0.97)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    maxHeight: 220,
  },
  cityMenuScroll: {
    maxHeight: 220,
  },
  cityMenuItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.12)",
  },
  cityMenuText: {
    color: "#fff",
    fontSize: 14,
  },
  alertBox: {
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.21)",
    borderRadius: 20,
    padding: 14,
    marginBottom: 10,
  },
  advisoryBox: {
    width: "100%",
    backgroundColor: "rgba(7,163,159,0.25)",
    borderRadius: 20,
    padding: 14,
    marginBottom: 10,
  },
  summaryBox: {
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.21)",
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
  },
  alertTitle: {
    color: "#fff",
    fontWeight: "700",
    marginBottom: 6,
  },
  alertText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    marginBottom: 2,
  },
  localTime: {
    fontSize: 16,
    color: "rgba(255,255,255,0.9)",
    marginBottom: 8,
    fontWeight: "600",
  },
  detailsGrid: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  detailCard: {
    width: "48%",
    height: 82,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.24)",
    borderRadius: 20,
    paddingHorizontal: 12,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  detailTextGroup: {
    flex: 1,
    marginLeft: 9,
  },
  detailLabel: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 12,
    marginBottom: 4,
  },
  detailValue: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
  cityChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    backgroundColor: "rgba(255,255,255,0.08)",
    marginRight: 10,
  },
  cityChipActive: {
    backgroundColor: "rgba(255,255,255,0.24)",
    borderColor: "rgba(255,255,255,0.75)",
  },
  cityChipText: {
    color: "rgba(255,255,255,0.9)",
    fontWeight: "600",
  },
  cityChipTextActive: {
    color: "#fff",
  },
  forecastCard: {
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.20)",
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignSelf: "center",
    marginTop: 14,
  },
  forecastTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
  },
  forecastScroll: {
    paddingBottom: 6,
  },
  pageScroll: {
    flex: 1,
    width: "100%",
  },
  pageScrollContent: {
    alignItems: "center",
    paddingTop: Platform.OS === "web" ? 92 : 128,
    paddingBottom: 126,
  },
  currentContent: {
    width: "100%",
    alignItems: "center",
  },
  forecastDayCard: {
    minWidth: 128,
    minHeight: 170,
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    marginRight: 10,
    backgroundColor: "rgba(255,255,255,0.24)",
  },
  forecastDay: {
    fontWeight: "700",
    marginBottom: 8,
  },
  forecastIcon: {
    marginBottom: 8,
  },
  forecastTemp: {
    color: "#fff",
    fontWeight: "700",
    marginBottom: 4,
  },
  forecastText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    marginBottom: 2,
  },
  bottomActionBar: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: Platform.OS === "web" ? 18 : 30,
    height: 70,
    maxWidth: 560,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderRadius: 22,
    backgroundColor: "rgba(11, 25, 49, 0.90)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
    shadowColor: "#020817",
    shadowOpacity: 0.34,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 18,
    elevation: 12,
  },
  bottomAction: {
    flex: 1,
    height: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  bottomActionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(7, 163, 159, 0.82)",
    marginRight: 9,
  },
  emergencyActionIcon: {
    backgroundColor: "rgba(230, 87, 87, 0.90)",
  },
  bottomActionText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  actionDivider: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  signInModalBackdrop: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "rgba(0,0,0,0.62)",
  },
  signInModalCard: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 20,
    padding: 22,
    backgroundColor: "#ffffff",
  },
  signInModalTitle: {
    color: "#12302f",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 10,
  },
  signInModalText: {
    color: "#355452",
    fontSize: 15,
    lineHeight: 22,
  },
  signInModalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 22,
  },
  signInModalCancel: {
    paddingVertical: 11,
    paddingHorizontal: 16,
    marginRight: 10,
  },
  signInModalCancelText: {
    color: "#355452",
    fontWeight: "700",
  },
  signInModalConfirm: {
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: "#07A39F",
  },
  signInModalConfirmText: {
    color: "#ffffff",
    fontWeight: "700",
  },
});
