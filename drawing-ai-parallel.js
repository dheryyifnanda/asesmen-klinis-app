// Backward-compatible entry point; Gemini is primary, Qwen is visual-only support, Groq is text-only cross-check.
export { runDrawingAiParallel, isDrawingAiProcessingAvailable } from "./drawing-ai-gemini.js";
