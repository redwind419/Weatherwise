import { getEmergencyHotline } from "../utils/emergencyContacts";

describe("emergency hotline helpers", () => {
  it("returns the local emergency number for the Philippines", () => {
    const result = getEmergencyHotline({ city: "Manila", countryCode: "PH", countryName: "Philippines" });

    expect(result.hotline).toBe("911");
    expect(result.service).toBe("Emergency services");
  });

  it("falls back to a standard number for unknown locations", () => {
    const result = getEmergencyHotline({ city: "Unknown city", countryCode: "ZZ", countryName: "Unknown" });

    expect(result.hotline).toBe("911");
  });
});
