export const DEMO_EMERGENCY_PHONE = "911";

const EMERGENCY_HOTLINES = {
  PH: {
    hotline: "911",
    service: "Emergency services",
    note: "Philippine emergency hotline",
  },
  US: {
    hotline: "911",
    service: "Emergency services",
    note: "U.S. emergency hotline",
  },
  GB: {
    hotline: "999",
    service: "Emergency services",
    note: "UK emergency hotline",
  },
  AU: {
    hotline: "000",
    service: "Emergency services",
    note: "Australian emergency hotline",
  },
  CA: {
    hotline: "911",
    service: "Emergency services",
    note: "Canadian emergency hotline",
  },
};

export function getEmergencyHotline(location = {}) {
  const countryCode = (location.countryCode || location.country || "").toUpperCase();
  const base = EMERGENCY_HOTLINES[countryCode] || {
    hotline: "911",
    service: "Emergency services",
    note: "Standard emergency hotline",
  };

  return {
    ...base,
    hotline: location.phoneNumber || base.hotline,
    note: location.phoneNumber
      ? "Using your saved emergency contact"
      : `${base.note}. Replace with your own number when ready.`,
  };
}
