import { useRouter, useLocalSearchParams } from "expo-router";
import { View, Text, TouchableOpacity, StyleSheet, Image, Alert, Platform, ImageBackground } from "react-native";
import { signOut } from "firebase/auth";
import { auth, db } from "../utils/firebaseConfig"; 
import * as ImagePicker from 'expo-image-picker';
import { WEATHER_BACKGROUNDS } from "../utils/weatherData";
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from "expo-blur";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { Dimensions } from "react-native";
import { getUser, removeUser, saveUser } from "../utils/storage";

const { width } = Dimensions.get("window");
export default function Profile() {
  const router = useRouter();
  const { email } = useLocalSearchParams();
  const bgImage = WEATHER_BACKGROUNDS.Clear;

  const [profileImage, setProfileImage] = useState(null);
  const [userEmail, setUserEmail] = useState('');
  const [username, setUsername] = useState('');

  useEffect(() => {
    const showCachedProfile = async () => {
      const cachedProfile = await getUser();
      const userId = auth.currentUser?.uid;
      if (cachedProfile?.uid === userId) {
        setUsername(cachedProfile.username || "No username set");
        setUserEmail(cachedProfile.email || auth.currentUser?.email || "No email available");
        setProfileImage(cachedProfile.profileImage || null);
      }
    };

    showCachedProfile();
  }, []);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userId = auth.currentUser?.uid;
        if (!userId) return;

        const docRef = doc(db, "users", userId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();

          // ✅ use username from Firestore
          setUsername(data.username || "No username set");
          setUserEmail(auth.currentUser?.email || "No email available");

          // ✅ profile image from Firestore
          setProfileImage(data.profileImage || null);
          await saveUser({
            uid: userId,
            username: data.username || "No username set",
            email: auth.currentUser?.email || data.email || "No email available",
            profileImage: data.profileImage || null,
          });
        } else {
          setUsername("No username set");
          setUserEmail(auth.currentUser?.email || "No email available");
          await saveUser({
            uid: userId,
            username: "No username set",
            email: auth.currentUser?.email || "No email available",
            profileImage: null,
          });
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    fetchUserData();
  }, [email]);

  const pickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Permission to access camera roll is required!');
        return;
      }

      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (pickerResult.canceled) return;

      const localUri = pickerResult.assets[0].uri;

      // ✅ Upload to Cloudinary
      const formData = new FormData();
      if (Platform.OS === "web") {
        const fetchRes = await fetch(localUri);
        const fileBlob = await fetchRes.blob();
        formData.append("file", fileBlob, "profile.jpg");
      } else {
        formData.append("file", {
          uri: localUri,
          type: "image/jpeg",
          name: `profile_${Date.now()}.jpg`,
        });
      }

      formData.append("upload_preset", "profiles"); // your Cloudinary preset

      const cloudResponse = await fetch(
        "https://api.cloudinary.com/v1_1/dbujvk8tt/image/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const cloudJson = await cloudResponse.json();
      if (!cloudResponse.ok) throw new Error(cloudJson.error?.message || "Cloudinary upload failed");

      const secureUrl = cloudJson.secure_url;

      // ✅ Save to Firestore
      const userId = auth.currentUser?.uid;
      if (userId) {
        await updateDoc(doc(db, "users", userId), {
          profileImage: secureUrl,
        });
      }

      setProfileImage(secureUrl);
      await saveUser({
        uid: userId,
        username,
        email: auth.currentUser?.email || userEmail,
        profileImage: secureUrl,
      });
      Alert.alert("Success", "Profile picture updated!");
    } catch (err) {
      console.error("Error picking image:", err);
      Alert.alert("Error", err.message || "Failed to update profile picture");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      await removeUser();
      // AuthRouteGuard observes the signed-out state and performs the single
      // redirect to /photos. Avoid a second replace while this route unmounts.
    } catch (error) {
      console.error("Logout failed:", error);
      Alert.alert("Logout failed", "Please try again.");
    }
  };

  return (
    <ImageBackground source={bgImage} style={styles.container} resizeMode="cover">
      <View style={styles.overlay} />

      <View style={styles.header}>
        <Text style={styles.headerEyebrow}>WEATHERWISE ACCOUNT</Text>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <BlurView intensity={32} tint="dark" style={styles.card}>
        <TouchableOpacity style={styles.profileIcon} onPress={pickImage}>
          {profileImage ? (
            <Image source={{ uri: profileImage }} style={styles.profileImage} />
          ) : (
            <Ionicons name="person-outline" size={45} color="#07A39F" />
          )}
          <View style={styles.cameraIcon}>
            <Text style={styles.cameraEmoji}>+</Text>
          </View>
        </TouchableOpacity>

        <Text style={styles.title}>{username}</Text>

        <View style={styles.infoBlock}>
          <View style={styles.infoIcon}><Ionicons name="mail-outline" size={20} color="#fff" /></View>
          <View style={styles.infoText}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{userEmail}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.primaryButton} onPress={() => router.replace("/")}> 
          <Ionicons name="home-outline" size={19} color="#fff" />
          <Text style={styles.buttonText}>Back to Home</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.dangerButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={19} color="#fff" />
          <Text style={styles.buttonText}>Logout</Text>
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
  header: {
    width: "100%",
    paddingTop: Platform.OS === "web" ? 34 : 58,
    paddingBottom: 18,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: "800",
    color: "#fff",
  },
  headerEyebrow: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: 3,
  },
  card: {
    width: width * 0.88,
    marginTop: 14,
    maxWidth: 460,
    backgroundColor: "rgba(13, 27, 52, 0.68)",
    padding: 24,
    borderRadius: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    overflow: "hidden",
    shadowColor: "#020817",
    shadowOpacity: 0.30,
    shadowOffset: { width: 0, height: 16 },
    shadowRadius: 24,
    elevation: 10,
  },
  profileIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "rgba(255,255,255,0.24)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
    position: "relative",
  },
  profileImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },
  cameraIcon: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(7,163,159,0.96)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
    shadowColor: "#07A39F",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  cameraEmoji: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "bold",
  },
  title: {
    fontSize: 27,
    fontWeight: "800",
    marginBottom: 18,
    textAlign: "center",
    color: "#fff",
  },
  infoBlock: {
    width: "100%",
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 14,
    backgroundColor: "rgba(255,255,255,0.22)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    marginBottom: 22,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(7,163,159,0.74)",
    marginRight: 12,
  },
  infoText: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "rgba(255,255,255,0.72)",
    marginBottom: 4,
  },
  value: {
    fontSize: 15,
    color: "#fff",
    fontWeight: "600",
  },
  primaryButton: {
    width: "100%",
    backgroundColor: "#07A39F",
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  dangerButton: {
    width: "100%",
    backgroundColor: "rgba(220, 53, 69, 0.92)",
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    marginLeft: 9,
  },
});
