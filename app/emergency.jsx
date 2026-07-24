import React, { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Linking, Alert, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getEmergencyHotline } from "../utils/emergencyContacts";

export default function EmergencySupportPage() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const location = useMemo(() => ({
    city: params.city || "Your location",
    countryCode: params.countryCode || "US",
    countryName: params.countryName || "United States",
  }), [params.city, params.countryCode, params.countryName]);

  const displayLocation = useMemo(() => {
    if (location.city && location.countryName && location.city !== "Your location") {
      return `${location.city}, ${location.countryName}`;
    }

    return "Current location detected by the app";
  }, [location.city, location.countryName]);

  const reason = params.reason || "weather";
  const hotlineInfo = getEmergencyHotline({
    ...location,
    phoneNumber: params.phoneNumber || null,
  });

  const handleCall = async () => {
    const phoneNumber = `tel:${hotlineInfo.hotline}`;
    const supported = await Linking.canOpenURL(phoneNumber);

    if (supported) {
      await Linking.openURL(phoneNumber);
    } else {
      Alert.alert("Unable to place call", "This device cannot open phone dialing from the app.");
    }
  };

  const handleConfirm = () => {
    Alert.alert(
      "Emergency contact",
      `This will open the phone dialer with ${hotlineInfo.hotline}. You will still need to press the final Call button yourself.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Open dialer", onPress: handleCall },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Ionicons name="call" size={34} color="#fff" />
          </View>
          <Text style={styles.title}>Emergency Support</Text>
          <Text style={styles.subtitle}>
            {reason === "typhoon"
              ? "A typhoon advisory is active for your area. This button opens the dialer so you can contact help safely without placing a real call automatically."
              : "Weather conditions may be dangerous. This opens the phone dialer so you can contact help safely without placing a real call automatically."}
          </Text>

          <View style={styles.infoBox}>
            <Text style={styles.label}>Location</Text>
            <Text style={styles.value}>{displayLocation}</Text>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.label}>Contact number</Text>
            <Text style={styles.hotline}>{hotlineInfo.hotline}</Text>
            <Text style={styles.service}>{hotlineInfo.service}</Text>
            <Text style={styles.note}>{hotlineInfo.note}</Text>
          </View>

          <TouchableOpacity style={styles.callButton} onPress={handleConfirm}>
            <Ionicons name="call-outline" size={20} color="#fff" />
            <Text style={styles.callButtonText}>Call now</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#071b2d",
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 16,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  backText: {
    color: "#fff",
    marginLeft: 8,
    fontWeight: "600",
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 24,
    padding: 20,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#dc3545",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#071b2d",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: "#4b5563",
    marginBottom: 16,
  },
  infoBox: {
    backgroundColor: "#f3f4f6",
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: "#6b7280",
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  hotline: {
    fontSize: 30,
    fontWeight: "800",
    color: "#dc3545",
    marginTop: 4,
  },
  service: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
    marginTop: 4,
  },
  note: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 4,
  },
  callButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#dc3545",
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 8,
  },
  callButtonText: {
    color: "#fff",
    fontWeight: "700",
    marginLeft: 8,
    fontSize: 16,
  },
});
