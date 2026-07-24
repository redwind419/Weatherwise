import React from "react";
import { Alert, View, Text, StyleSheet, TouchableOpacity, ImageBackground } from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from "expo-blur";
import { useRouter } from "expo-router";
import { useTheme } from "../utils/theme";
import { WEATHER_BACKGROUNDS } from "../utils/weatherData";
import { auth } from "../utils/firebaseConfig";

export default function Settings() {
  const router = useRouter();
  const { setTheme, isDark } = useTheme();
  const bgImage = WEATHER_BACKGROUNDS.Clear;

  const handleToggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  const handleProfilePress = () => {
    if (auth.currentUser) {
      router.push("/profile");
      return;
    }

    Alert.alert(
      "Create an account",
      "Create an account or sign in to view and manage your profile.",
      [
        { text: "Not now", style: "cancel" },
        { text: "Sign In", onPress: () => router.push("/login") },
        { text: "Create Account", onPress: () => router.push("/signup") },
      ]
    );
  };

  return (
    <ImageBackground source={bgImage} style={styles.container} resizeMode="cover">
      <View style={[styles.overlay, isDark ? styles.darkOverlay : styles.lightOverlay]} />
      <TouchableOpacity accessibilityLabel="Go back" style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="chevron-back" size={20} color="#fff" />
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      <BlurView intensity={32} tint="dark" style={[styles.card, isDark ? styles.cardDark : styles.cardLight]}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Control app features & preferences</Text>

        <View style={[styles.settingRow, isDark ? styles.settingRowDark : null]}>
          <View style={styles.settingInfo}>
            <View style={styles.settingIcon}><Ionicons name="notifications-outline" size={19} color="#fff" /></View>
            <Text style={[styles.settingLabel, isDark ? styles.settingLabelDark : null]}>Notifications</Text>
          </View>
          <View style={styles.togglePlaceholder}>
            <Text style={styles.toggleText}>On</Text>
          </View>
        </View>

        <View style={[styles.settingRow, isDark ? styles.settingRowDark : null]}>
          <View style={styles.settingInfo}>
            <View style={styles.settingIcon}><Ionicons name={isDark ? "moon-outline" : "sunny-outline"} size={19} color="#fff" /></View>
            <Text style={[styles.settingLabel, isDark ? styles.settingLabelDark : null]}>Theme</Text>
          </View>
          <TouchableOpacity
            style={[styles.themeButton, isDark ? styles.themeButtonDark : styles.themeButtonLight]}
            onPress={handleToggleTheme}
          >
            <Text style={[styles.themeButtonText, isDark ? styles.themeButtonTextDark : null]}>
              {isDark ? "Dark" : "Light"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.settingRow, isDark ? styles.settingRowDark : null]}>
          <View style={styles.settingInfo}>
            <View style={styles.settingIcon}><Ionicons name="sync-outline" size={19} color="#fff" /></View>
            <Text style={[styles.settingLabel, isDark ? styles.settingLabelDark : null]}>Auto updates</Text>
          </View>
          <View style={styles.togglePlaceholder}>
            <Text style={styles.toggleText}>Off</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.btn}
          onPress={handleProfilePress}
        >
          <Ionicons name="person-outline" size={19} color="#fff" />
          <Text style={styles.btnText}>Go to Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.secondaryBtn]}
          onPress={() => router.push("/settings/advanced")}
        >
          <Ionicons name="options-outline" size={19} color="#fff" />
          <Text style={styles.btnText}>Advanced Settings</Text>
        </TouchableOpacity>
      </BlurView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    height: "100%",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(5, 13, 30, 0.42)",
  },
  backButton: {
    position: "absolute",
    top: 52,
    left: 18,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 16,
    backgroundColor: "rgba(14, 28, 53, 0.60)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.26)",
    zIndex: 10,
  },
  backText: {
    color: "#fff",
    fontWeight: "600",
    marginLeft: 8,
  },
  card: {
    backgroundColor: "rgba(13, 27, 52, 0.68)",
    padding: 22,
    borderRadius: 24,
    alignItems: "center",
    width: "90%",
    maxWidth: 460,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    overflow: "hidden",
    shadowColor: "#020817",
    shadowOpacity: 0.30,
    shadowOffset: { width: 0, height: 16 },
    shadowRadius: 24,
    elevation: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 10,
  },
  subtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 15,
    marginBottom: 22,
    textAlign: "center",
  },
  settingRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 13,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "rgba(255,255,255,0.21)",
    marginBottom: 12,
  },
  settingLabel: {
    color: "rgba(255,255,255,0.9)",
    fontWeight: "600",
  },
  settingInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  settingIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(7,163,159,0.74)",
    marginRight: 11,
  },
  togglePlaceholder: {
    backgroundColor: "rgba(255,255,255,0.24)",
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  toggleText: {
    color: "rgba(255,255,255,0.9)",
    fontWeight: "700",
  },
  btn: {
    backgroundColor: "#07A39F",
    padding: 16,
    borderRadius: 18,
    width: "100%",
    alignItems: "center",
    marginTop: 14,
    flexDirection: "row",
    justifyContent: "center",
  },
  secondaryBtn: {
    backgroundColor: "rgba(255,255,255,0.22)",
    marginTop: 10,
  },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16, marginLeft: 9 },
});
