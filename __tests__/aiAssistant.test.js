import { createWelcomeMessage, buildReply } from "../utils/aiAssistant";

describe("ai assistant helpers", () => {
  it("builds a welcome message from live weather context", () => {
    const context = {
      city: "Manila",
      temp: 31,
      description: "Heavy rain",
      alerts: ["Heavy rainfall warning"],
    };

    const welcome = createWelcomeMessage(context);

    expect(welcome).toContain("Manila");
    expect(welcome).toContain("31°C");
    expect(welcome).toContain("Heavy rain");
  });

  it("uses weather context in replies instead of generic text", () => {
    const context = {
      city: "Tokyo",
      temp: 24,
      description: "Cloudy",
      alerts: [],
    };

    const reply = buildReply("Should I bring an umbrella?", context);

    expect(reply).toContain("Tokyo");
    expect(reply).toContain("cloudy");
    expect(reply).toContain("umbrella");
  });
});
