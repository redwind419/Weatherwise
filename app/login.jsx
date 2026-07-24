import React, { useState } from "react";
import { ActivityIndicator, View, TextInput, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { onAuthStateChanged, signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../utils/firebaseConfig"; // ✅ make sure db is exported in firebaseConfig
import { doc, getDoc } from "firebase/firestore";
import { saveUser } from "../utils/storage";


export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        router.replace("/photos"); // or your main page
      }
    });
    return unsubscribe;
  }, []);

  const cacheProfileInBackground = async (user) => {
    try {
      const docRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists() || auth.currentUser?.uid !== user.uid) return;

      const profile = docSnap.data();
      await saveUser({
        uid: user.uid,
        username: profile.username || "No username set",
        email: user.email || profile.email || "No email available",
        profileImage: profile.profileImage || null,
      });
    } catch (error) {
      console.warn("Unable to refresh local profile cache:", error);
    }
  };

  const handleLogin = async () => {
    if (isSubmitting) return;
    setErrorMessage("");
    setIsSubmitting(true);
    try {
      // 🔹 Firebase login
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 🔹 Fetch role from Firestore
      router.replace("/photos");
      void cacheProfileInBackground(user);
    } catch (error) {
      setIsSubmitting(false);
      if (
        error.code === "auth/invalid-email" ||
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        setErrorMessage("Invalid email or password.");
      } else if (error.code === "auth/too-many-requests") {
        setErrorMessage("Too many attempts. Try again later.");
      } else {
        setErrorMessage("Something went wrong. Please try again.");
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Text style={styles.logo}>Log In</Text>
        <View style={styles.gradientLine} />
      </View>
      
      <View style={styles.card}>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in to your account</Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#8E8E8E"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#8E8E8E"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity onPress={() => router.push("/forgot-password")} style={styles.forgotPasswordButton}>
          <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
        </TouchableOpacity>

        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

        <TouchableOpacity
          disabled={isSubmitting}
          style={[styles.loginButton, isSubmitting && styles.loginButtonDisabled]}
          onPress={handleLogin}
        >
          {isSubmitting ? <ActivityIndicator color="rgb(7, 163, 159)" /> : <Text style={styles.loginButtonText}>Sign In</Text>}
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity style={styles.signupButton} onPress={() => router.push("/signup")}>
          <Text style={styles.signupButtonText}>Create New Account</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.backButton} onPress={() => router.replace("/")}>
          <Text style={styles.backButtonText}>Back</Text>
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
  loginButton: {
    backgroundColor: "transparent",
    paddingVertical: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgb(7, 163, 159)",
    marginBottom: 16,
  },
  loginButtonDisabled: {
    opacity: 0.65,
  },
  loginButtonText: {
    color: "rgb(7, 163, 159)",
    fontWeight: "600",
    fontSize: 16,
    textAlign: "center",
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgb(7, 163, 159)",
  },
  dividerText: {
    color: "rgb(7, 163, 159)",
    paddingHorizontal: 16,
    fontSize: 14,
  },
  signupButton: {
    backgroundColor: "rgb(7, 163, 159)",
    paddingVertical: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgb(255, 255, 255)",
    marginBottom: 12,
  },
  signupButtonText: {
    color: "rgb(255, 255, 255)",
    fontWeight: "600",
    fontSize: 16,
    textAlign: "center",
  },
  backButton: {
    backgroundColor: "rgb(7, 163, 159)",
    paddingVertical: 12,
    borderRadius: 24,
  },
  backButtonText: {
    color: "rgb(255, 255, 255)",
    fontSize: 14,
    textAlign: "center",
  },
  forgotPasswordButton: {
    alignSelf: "flex-end",
    marginBottom: 12,
  },
  forgotPasswordText: {
    color: "rgb(7, 163, 159)",
    fontSize: 14,
    fontWeight: "600",
  },
  errorText: {
    color: "rgb(7, 163, 159)",
    textAlign: "center",
    marginBottom: 16,
    fontSize: 14,
  },
});
