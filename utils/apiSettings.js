import AsyncStorage from "@react-native-async-storage/async-storage";

const AI_API_KEY = "weatherwise_ai_api_key";
const AI_API_ENDPOINT = "weatherwise_ai_endpoint";
const AI_API_MODEL = "weatherwise_ai_model";

export async function saveAiSettings({ apiKey, apiUrl, model }) {
  try {
    if (apiKey != null) {
      await AsyncStorage.setItem(AI_API_KEY, apiKey);
    }
    if (apiUrl != null) {
      await AsyncStorage.setItem(AI_API_ENDPOINT, apiUrl);
    }
    if (model != null) {
      await AsyncStorage.setItem(AI_API_MODEL, model);
    }
  } catch (error) {
    console.error("Error saving AI settings", error);
  }
}

export async function getAiSettings() {
  try {
    const [apiKey, apiUrl, model] = await Promise.all([
      AsyncStorage.getItem(AI_API_KEY),
      AsyncStorage.getItem(AI_API_ENDPOINT),
      AsyncStorage.getItem(AI_API_MODEL),
    ]);

    return {
      apiKey: apiKey || null,
      apiUrl: apiUrl || null,
      model: model || null,
    };
  } catch (error) {
    console.error("Error reading AI settings", error);
    return {
      apiKey: null,
      apiUrl: null,
      model: null,
    };
  }
}

export async function clearAiSettings() {
  try {
    await Promise.all([
      AsyncStorage.removeItem(AI_API_KEY),
      AsyncStorage.removeItem(AI_API_ENDPOINT),
      AsyncStorage.removeItem(AI_API_MODEL),
    ]);
  } catch (error) {
    console.error("Error clearing AI settings", error);
  }
}
