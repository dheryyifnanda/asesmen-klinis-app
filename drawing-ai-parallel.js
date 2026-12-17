// Backward-compatible entry point; Gemini is primary, Qwen is visual-only support, and xAI Grok is a text-only fallback/cross-check.
export { runDrawingAiParallel, isDrawingAiProcessingAvailable } from "./drawing-ai-gemini.js";
