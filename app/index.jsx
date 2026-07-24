import { useState, useEffect } from "react";
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity, Image } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../utils/firebaseConfig"; 

export default function Index() {
  const router = useRouter();
  const { signIn } = useLocalSearchParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
      } else {
        setUser(null);
        // Keep user on the landing page when logged out
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    // Weather is the default destination. The welcome screen is displayed only
    // when the guest explicitly chooses to sign in.
    if (!loading && (user || signIn !== "true")) {
      router.replace("/photos");
    }
  }, [loading, router, signIn, user]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E4405F" />
      </View>
    );
  }

  if (!user) {
    return (
      
      <View style={styles.container}>
        <View style={styles.logoContainer}>
          <Image
          source={require("../assets/images/weather-icon.png")}
          style={styles.logoIcon}
         resizeMode="contain"
    />
          <Text style={styles.logo}>Weather Wise</Text>
          <View style={styles.gradientLine} />
        </View>
        
       
        <Text style={styles.subtitle}>
          A smart weather updates and communications app.
        </Text>
        
        <TouchableOpacity style={styles.loginBtn} onPress={() => router.push("/signup")}>
          <Text style={styles.loginBtnText}>Get Started</Text>
        </TouchableOpacity>
        
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <TouchableOpacity onPress={() => router.push("/login")}>
            <Text style={styles.loginLink}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "rgb(255, 255, 255)",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgb(255, 255, 255)",
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  logo: {
    fontSize: 36,
    fontWeight: "bold",
    color: "rgb(7, 163, 159)",
    letterSpacing: 1,
    marginBottom: 8,
  },
  gradientLine: {
    width: 60,
    height: 3,
    backgroundColor: "rgb(7, 163, 159)",
    borderRadius: 2,
  },
  subtitle: {
    fontSize: 16,
    color: "rgb(7, 163, 159)",
    textAlign: "center",
    marginBottom: 40,
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  loginBtn: {
    backgroundColor: "rgb(7, 163, 159)",
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 8,
    width: "100%",
    maxWidth: 300,
    shadowColor: "rgb(4, 107, 104)",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  loginBtnText: {
    color: "rgb(255, 255, 255)",
    fontWeight: "600",
    fontSize: 16,
    textAlign: "center",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 30,
  },
  footerText: {
    color: "rgb(142, 142, 142)",
    fontSize: 14,
    marginRight: 8,
  },
  loginLink: {
    color: "rgb(7, 163, 159)",
    fontSize: 14,
    fontWeight: "600",
  },
  logoIcon: {
  width: 90,
  height: 90,
  marginBottom: 16,
},
});
