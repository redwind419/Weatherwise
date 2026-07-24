import { getWeatherAlerts, getWeatherSummary } from "../utils/weatherApi";

describe("weather alert helpers", () => {
  it("returns severe warnings when thresholds are exceeded", () => {
    const alerts = getWeatherAlerts({
      hourly: {
        time: ["2026-07-02T11:00"],
        windspeed_10m: [55],
        windgusts_10m: [90],
        precipitation: [25],
        pressure_msl: [960],
      },
      current_weather: { time: "2026-07-02T11:00" },
    });

    expect(alerts.some((alert) => alert.type === "wind")).toBe(true);
    expect(alerts.some((alert) => alert.type === "rain")).toBe(true);
    expect(alerts.some((alert) => alert.type === "pressure")).toBe(true);
  });

  it("builds a simple weather summary for the user", () => {
    const summary = getWeatherSummary({
      main: "Rain",
      description: "Heavy rain",
      temp: 24,
      alerts: [{ severity: "high", message: "Strong winds and heavy rain" }],
    });

    expect(summary).toContain("strong");
    expect(summary).toContain("prepare");
  });
});
