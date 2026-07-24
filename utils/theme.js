import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const THEME_STORAGE_KEY = "weatherwise_app_theme";

const ThemeContext = createContext({
  theme: "light",
  setTheme: () => {},
  isDark: false,
});

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState("light");

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (stored === "dark" || stored === "light") {
          setThemeState(stored);
        }
      } catch (error) {
        console.error("Unable to load theme preference", error);
      }
    };

    loadTheme();
  }, []);

  const setTheme = async (value) => {
    const nextTheme = value === "dark" ? "dark" : "light";
    setThemeState(nextTheme);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.error("Unable to save theme preference", error);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, isDark: theme === "dark" }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
