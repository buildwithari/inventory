import "server-only";

// Gemini is used only for dish images (stage 5). Text features use Claude (./claude.ts).
export function imagesAvailable(): boolean {
  return !!process.env.GEMINI_API_KEY;
}
