// Explicit service evidence, never inferred from distance or phone digits.
export type Fit = {
  kind: string;
  contact: string;
  window: string;
  limit: string;
  sources: string[];
  voiceOnly?: boolean;
};

const unhoused = "https://www.211la.org/unhoused-services";
export const guide: Record<string, Fit> = {
  "211-la": {
    kind: "Resource navigation",
    contact: "Use browser chat or search at 211 LA. Text is listed, but the destination and instructions are unconfirmed.",
    window: "Chat and text hours unconfirmed.",
    limit: "Information only. No bed or appointment guaranteed.",
    sources: ["https://www.211la.org/get-help", unhoused]
  },
  "la-county-winter-shelter": {
    kind: "Winter shelter inquiry",
    contact: "Voice hotline",
    window: "Nov 1, 2026 to Mar 31, 2027. Site hours vary.",
    limit: "An inquiry is not a reservation. No bed guaranteed.",
    sources: [unhoused], voiceOnly: true
  },
  lahsa: {
    kind: "Housing navigation",
    contact: "Use the LAHSA website to find a Coordinated Entry System access center.",
    window: "Hours vary by center. Check before traveling.",
    limit: "Not a bed or confirmation of same-night help.",
    sources: ["https://www.lahsa.org/Get-Help"]
  },
  "hollywood-hub": {
    kind: "Walk-in case management",
    contact: "1711 North Van Ness Avenue, Los Angeles. Ask about housing paperwork or replacing documents.",
    window: "Monday to Friday, 8:30 am to 2 pm PT. Check holiday closures before traveling.",
    limit: "Not a shelter. No appointment guaranteed.",
    sources: ["https://hollywoodhub.org/services"]
  },
  "saban-hollywood": {
    kind: "Routine clinic",
    contact: "6043 Hollywood Boulevard, Los Angeles. Check the clinic website for appointment options.",
    window: "Appointment times unconfirmed.",
    limit: "Not crisis support. No appointment guaranteed.",
    sources: ["https://www.sabancommunityclinic.org/locations/hollywood-health-center"]
  },
  "988-lifeline": {
    kind: "Mental health crisis support",
    contact: "Text 988 or use Lifeline chat at 988lifeline.org.",
    window: "24/7 crisis support.",
    limit: "Not a routine clinic or housing service.",
    sources: ["https://988lifeline.org/terms-of-service/", "https://www.lahsa.org/Get-Help"]
  }
};
