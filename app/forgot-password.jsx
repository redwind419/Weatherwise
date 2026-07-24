import React, { useState } from "react";
import { View, TextInput, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { useRouter } from "expo-router";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../utils/firebaseConfig";

export default function ForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleReset = async () => {
    if (!email.trim()) {
      setMessage("Please enter your email address.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMessage("Password reset email sent. Check your inbox.");
      Alert.alert("Check your email", "We sent a password reset link to your email address.");
    } catch (error) {
      if (error.code === "auth/invalid-email") {
        setMessage("Please enter a valid email address.");
      } else if (error.code === "auth/user-not-found") {
        setMessage("No account found with that email.");
      } else {
        setMessage("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Text style={styles.logo}>Reset Password</Text>
        <View style={styles.gradientLine} />
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Forgot your password?</Text>
        <Text style={styles.subtitle}>Enter your email and we’ll send you a reset link.</Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#8E8E8E"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        {message ? <Text style={styles.messageText}>{message}</Text> : null}

        <TouchableOpacity style={styles.resetButton} onPress={handleReset} disabled={loading}>
          <Text style={styles.resetButtonText}>{loading ? "Sending..." : "Send Reset Link"}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Back to Sign In</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgb(255, 255, 255)",
    padding: 20,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 30,
  },
  logo: {
    fontSize: 32,
    fontWeight: "bold",
    color: "rgb(7, 163, 159)",
    letterSpacing: 1,
    marginBottom: 8,
  },
  gradientLine: {
    width: 120,
    height: 3,
    borderRadius: 999,
    backgroundColor: "rgb(7, 163, 159)",
  },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "rgb(255, 255, 255)",
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgb(255, 255, 255)",
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    marginBottom: 8,
    textAlign: "center",
    color: "rgb(7, 163, 159)",
  },
  subtitle: {
    fontSize: 16,
    color: "rgb(7, 163, 159)",
    textAlign: "center",
    marginBottom: 24,
  },
  input: {
    borderWidth: 1,
    borderColor: "rgb(7, 163, 159)",
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
    fontSize: 16,
    backgroundColor: "rgb(255, 255, 255)",
    color: "rgb(7, 163, 159)",
  },
  resetButton: {
    backgroundColor: "rgb(7, 163, 159)",
    paddingVertical: 16,
    borderRadius: 24,
    marginBottom: 12,
  },
  resetButtonText: {
    color: "rgb(255, 255, 255)",
    fontWeight: "600",
    fontSize: 16,
    textAlign: "center",
  },
  backButton: {
    backgroundColor: "transparent",
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgb(7, 163, 159)",
  },
  backButtonText: {
    color: "rgb(7, 163, 159)",
    fontSize: 14,
    textAlign: "center",
    fontWeight: "600",
  },
  messageText: {
    color: "rgb(7, 163, 159)",
    textAlign: "center",
    marginBottom: 16,
    fontSize: 14,
  },
});
