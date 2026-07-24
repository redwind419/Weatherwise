import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ImageBackground, TextInput, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { WEATHER_BACKGROUNDS } from "../../utils/weatherData";
import { Ionicons } from '@expo/vector-icons';
import { getAiSettings, saveAiSettings } from "../../utils/apiSettings";

export default function AdvancedSettings() {
  const router = useRouter();
  const bgImage = WEATHER_BACKGROUNDS.Clear;
  const [apiKey, setApiKey] = useState("");
  const [apiUrl, setApiUrl] = useState("");
  const [model, setModel] = useState("chat-bison@001");

  useEffect(() => {
    const loadSettings = async () => {
      const settings = await getAiSettings();
      setApiKey(settings.apiKey || "");
      setApiUrl(settings.apiUrl || "");
      setModel(settings.model || "chat-bison@001");
    };

    loadSettings();
  }, []);

  const handleSave = async () => {
    await saveAiSettings({ apiKey, apiUrl, model });
    Alert.alert("Saved", "AI settings saved successfully.");
  };

  return (
    <ImageBackground source={bgImage} style={styles.container} resizeMode="cover">
      <View style={styles.overlay} />
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="chevron-back" size={20} color="#fff" />
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.card} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Advanced Settings</Text>
        <Text style={styles.subtitle}>Enter your Google AI Studio API details below.</Text>

        <View style={styles.fieldRow}>
          <Text style={styles.fieldLabel}>AI API Key</Text>
          <TextInput
            style={styles.fieldInput}
            placeholder="Enter your API key"
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={apiKey}
            onChangeText={setApiKey}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <View style={styles.fieldRow}>
          <Text style={styles.fieldLabel}>API Endpoint</Text>
          <TextInput
            style={styles.fieldInput}
            placeholder="https://.../predict"
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={apiUrl}
            onChangeText={setApiUrl}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <View style={styles.fieldRow}>
          <Text style={styles.fieldLabel}>Model</Text>
          <TextInput
            style={styles.fieldInput}
            placeholder="chat-bison@001"
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={model}
            onChangeText={setModel}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <TouchableOpacity style={styles.btn} onPress={handleSave}>
          <Text style={styles.btnText}>Save AI Settings</Text>
        </TouchableOpacity>

        <View style={styles.noteBox}>
          <Text style={styles.noteTitle}>Where to put your API key</Text>
          <Text style={styles.noteText}>
            Paste your Google AI Studio key into the "AI API Key" field. The endpoint should be the REST URL from your Google AI Studio project.
          </Text>
        </View>
      </ScrollView>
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
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  backButton: {
    position: "absolute",
    top: 52,
    left: 18,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.55)",
    zIndex: 10,
  },
  backText: {
    color: "#fff",
    fontWeight: "600",
    marginLeft: 8,
  },
  card: {
    width: "94%",
    maxWidth: 420,
    padding: 22,
    borderRadius: 26,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "stretch",
    marginTop: 110,
    marginBottom: 28,
  },
  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 10,
  },
  subtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 15,
    marginBottom: 18,
    textAlign: "left",
  },
  fieldRow: {
    marginBottom: 16,
  },
  fieldLabel: {
    color: "rgba(255,255,255,0.9)",
    marginBottom: 8,
    fontWeight: "600",
  },
  fieldInput: {
    backgroundColor: "rgba(255,255,255,0.08)",
    color: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  btn: {
    backgroundColor: "#07A39F",
    padding: 16,
    borderRadius: 20,
    alignItems: "center",
    marginTop: 10,
  },
  btnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
  noteBox: {
    marginTop: 18,
    padding: 14,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  noteTitle: {
    color: "#fff",
    fontWeight: "700",
    marginBottom: 8,
  },
  noteText: {
    color: "rgba(255,255,255,0.8)",
    lineHeight: 20,
  },
});