// Features switched off because what they show is invented or not ready.
// Flip a flag to true to bring its pages, API routes and links back.
export const FEATURES: Record<"kundli" | "discover" | "stories" | "muhurat", boolean> = {
  kundli: false, // kundli match and birth-chart readings
  discover: false, // "describe your vibe" AI match
  stories: false, // couple stories and diaries
  muhurat: false, // wedding date finder: hidden until a pandit verifies the dates
};
