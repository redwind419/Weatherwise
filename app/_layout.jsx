import { useEffect, useState } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ThemeProvider, useTheme } from "../utils/theme";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../utils/firebaseConfig";

const isProtectedRoute = (segments) => {
  const [first, second] = segments;
  return first === "ai"
    || first === "profile"
    || first === "search"
    || (first === "photos" && Boolean(second));
};

function AuthRouteGuard({ children }) {
  const router = useRouter();
  const segments = useSegments();
  const [authResolved, setAuthResolved] = useState(false);
  const [user, setUser] = useState(null);
  const protectedRoute = isProtectedRoute(segments);

  useEffect(() => onAuthStateChanged(auth, (firebaseUser) => {
    setUser(firebaseUser);
    setAuthResolved(true);
  }), []);

  useEffect(() => {
    if (authResolved && protectedRoute && !user) {
      router.replace("/photos");
    }
  }, [authResolved, protectedRoute, router, user]);

  // Keep the navigator mounted after logout so the redirect above has a
  // navigator that can receive it. We only hide protected content while
  // Firebase is still restoring the initial auth session.
  if (protectedRoute && !authResolved) {
    return null;
  }

  return children;
}

function ThemeAwareApp() {
  const { isDark } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} backgroundColor={isDark ? "#000000" : "#ffffff"} />
      <AuthRouteGuard>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: isDark ? "#000000" : "#ffffff" },
          }}
        />
      </AuthRouteGuard>
    </>
  );
}

export default function Layout() {
  return (
    <ThemeProvider>
      <ThemeAwareApp />
    </ThemeProvider>
  );
}
