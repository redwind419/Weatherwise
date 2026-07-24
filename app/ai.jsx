import React, { useEffect, useMemo, useRef, useState } from "react";
import { Dimensions } from "react-native";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { WEATHER_BACKGROUNDS } from "../utils/weatherData";
import { auth } from "../utils/firebaseConfig";
import {
  INITIAL_MESSAGES,
  createWelcomeMessage,
  getAssistantReply,
  extractCityName,
} from "../utils/aiAssistant";
import { fetchWeatherContextForCity } from "../utils/weatherApi";

export default function AICompanion() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [authResolved, setAuthResolved] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const bgImage = WEATHER_BACKGROUNDS.Clear;
  const [messages, setMessages] = useState(() => INITIAL_MESSAGES);
  const [draft, setDraft] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [activeWeatherContext, setActiveWeatherContext] = useState(null);
  const scrollViewRef = useRef(null);
  const windowHeight = Dimensions.get("window").height;
  const [expanded, setExpanded] = useState(false);
  const shouldExpand = expanded || (messages && messages.length > 1);
  const dynamicCardStyle = {
    height: shouldExpand ? Math.round(windowHeight * 0.85) : Math.round(windowHeight * 0.5),
    minHeight: shouldExpand ? 240 : 160,
  };
  const keyboardViewStyle = messages && messages.length > 1
    ? styles.keyboardView
    : { ...styles.keyboardView, justifyContent: "center", paddingTop: 24 };

  useEffect(() => onAuthStateChanged(auth, (user) => {
    setAuthenticated(Boolean(user));
    setAuthResolved(true);
    if (!user) {
      router.replace("/photos");
    }
  }), [router]);

  const weatherContext = useMemo(() => {
    try {
      return params.weatherContext ? JSON.parse(params.weatherContext) : null;
    } catch (error) {
      return null;
    }
  }, [params.weatherContext]);

  useEffect(() => {
    if (weatherContext) {
      setActiveWeatherContext(weatherContext);
      setMessages([
        {
          id: "1",
          role: "assistant",
          text: createWelcomeMessage(weatherContext),
        },
      ]);
    }
  }, [weatherContext]);

  const sendMessage = async () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      return;
    }

    const userMessage = { id: `${Date.now()}-user`, role: "user", text: trimmed };
    setMessages((current) => [...current, userMessage]);
    setDraft("");
    setIsTyping(true);
    // ensure the card expands on mobile so the new messages are visible
    setExpanded(true);

    try {
      const cityName = extractCityName(trimmed);
      let currentWeatherContext = activeWeatherContext || weatherContext;

      if (cityName) {
        const fetchedContext = await fetchWeatherContextForCity(cityName);
        if (fetchedContext) {
          currentWeatherContext = fetchedContext;
          setActiveWeatherContext(fetchedContext);
        } else {
          setMessages((current) => [
            ...current,
            {
              id: `${Date.now()}-assistant`,
              role: "assistant",
              text: `I couldn't find weather data for ${cityName}. Please try another city name.`,
            },
          ]);
          return;
        }
      }

      const reply = await getAssistantReply({ message: trimmed, weatherContext: currentWeatherContext });
      setMessages((current) => {
        const next = [...current, { id: `${Date.now()}-assistant`, role: "assistant", text: reply }];
        // give RN a moment to layout, then scroll to bottom so reply is visible on mobile
        setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 220);
        // extra scroll in case layout is slower on some Android devices
        setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 600);
        return next;
      });
    } catch (error) {
      setMessages((current) => [
        ...current,
        { id: `${Date.now()}-assistant`, role: "assistant", text: "I hit a snag, but the latest weather context is still available. Try again in a moment." },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  useEffect(() => {
    if (scrollViewRef.current) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 120);
    }
  }, [messages, isTyping]);
  
  const handleContentSizeChange = (_width, height) => {
    try {
      // Scroll to the bottom using content height; include extra delayed attempts
      scrollViewRef.current?.scrollTo({ y: height, animated: true });
      setTimeout(() => scrollViewRef.current?.scrollTo({ y: height, animated: true }), 160);
      setTimeout(() => scrollViewRef.current?.scrollTo({ y: height, animated: true }), 420);
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showListener = Keyboard.addListener(showEvent, (event) => {
      const h = event?.endCoordinates?.height || 300;
      setKeyboardHeight(h);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 120);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 420);
    });
    const hideListener = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

  if (!authResolved || !authenticated) {
    return null;
  }

  return (
    <ImageBackground source={bgImage} style={styles.container} resizeMode="cover">
      <View style={styles.overlay} />

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="chevron-back" size={20} color="#fff" />
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      <KeyboardAvoidingView
        style={keyboardViewStyle}
        behavior={"padding"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 80}
      >
        <View style={[styles.card, dynamicCardStyle]}>
          <Text style={styles.title}>AI Companion</Text>
          <Text style={styles.subtitle}>Ask anything about the weather and nearby conditions.</Text>

          <ScrollView
            ref={scrollViewRef}
            style={styles.chatScroll}
            contentContainerStyle={[styles.chatContent, styles.chatContentGrow, { paddingBottom: keyboardHeight + 18 }]}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={handleContentSizeChange}
          >
            {messages.map((message) => {
              const isUser = message.role === "user";
              return (
                <View
                  key={message.id}
                  style={[
                    styles.messageBubble,
                    isUser ? styles.userBubble : styles.assistantBubble,
                  ]}
                >
                  <Text style={[styles.messageText, isUser && styles.userText]}>
                    {message.text}
                  </Text>
                </View>
              );
            })}
            {isTyping ? (
              <View style={[styles.messageBubble, styles.assistantBubble]}>
                <Text style={styles.messageText}>Thinking…</Text>
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Ask about rain, wind, alerts, or a city..."
              placeholderTextColor="rgba(255,255,255,0.6)"
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
            />
            <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
              <Ionicons name="send" size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          <Text style={styles.hint}>It uses your live weather context and can also use an external AI provider if you provide an API key.</Text>
        </View>
      </KeyboardAvoidingView>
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
  keyboardView: {
    flex: 1,
    width: "100%",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  card: {
    width: "94%",
    maxWidth: 420,
    padding: 18,
    borderRadius: 24,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "space-between",
    alignSelf: "center",
  },
  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#fff",
  },
  subtitle: {
    marginTop: 6,
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 16,
  },
  chatScroll: {
    width: "100%",
    flex: 1,
    marginBottom: 12,
  },
  chatContent: {
    flexGrow: 1,
    justifyContent: "flex-end",
    paddingBottom: 14,
  },
  chatContentGrow: {
    flexGrow: 1,
  },
  messageBubble: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 18,
    marginBottom: 10,
    maxWidth: "85%",
  },
  assistantBubble: {
    backgroundColor: "rgba(255,255,255,0.12)",
    alignSelf: "flex-start",
  },
  userBubble: {
    backgroundColor: "rgba(7,163,159,0.85)",
    alignSelf: "flex-end",
  },
  messageText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 15,
  },
  userText: {
    color: "#fff",
  },
  inputRow: {
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 28,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  input: {
    flex: 1,
    color: "rgba(255,255,255,0.9)",
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  hint: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    textAlign: "center",
  },
});
