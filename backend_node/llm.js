import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

// Centralized Gemini access layer.
//
// Design goal: the multi-agent system must do *real* LLM reasoning when a key is
// configured, but must also stay runnable for demos, tests, and CI when no key
// is present. So this module exposes a single `generate()` entrypoint that
// returns `null` when the LLM is unavailable, letting each agent fall back to a
// deterministic response instead of crashing.

const apiKey = process.env.GEMINI_API_KEY;
const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

// Only instantiate the client when a key exists; otherwise we run offline.
const client = apiKey ? new GoogleGenAI({ apiKey }) : null;

export function isLlmEnabled() {
  return Boolean(client);
}

/**
 * Run a single-turn generation against Gemini.
 *
 * @param {string} systemInstruction - The agent's role/persona instruction.
 * @param {string} prompt - The concrete task, including any tool-fetched context.
 * @returns {Promise<string|null>} Model text, or `null` if the LLM is disabled/failed.
 */
export async function generate(systemInstruction, prompt) {
  if (!client) return null;
  try {
    const res = await client.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        systemInstruction,
        // Keep responses focused and reasonably sized for a study assistant.
        temperature: 0.7,
        maxOutputTokens: 1024
      }
    });
    return res.text?.trim() || null;
  } catch (err) {
    // Never let an LLM outage take down the request path; degrade gracefully.
    console.error('[llm] Gemini generation failed, falling back:', err.message);
    return null;
  }
}

/**
 * Ask Gemini to return strict JSON and parse it. Falls back to `null` on any
 * failure so callers can use a deterministic default.
 *
 * @param {string} systemInstruction
 * @param {string} prompt
 * @returns {Promise<any|null>}
 */
export async function generateJson(systemInstruction, prompt) {
  if (!client) return null;
  try {
    const res = await client.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.6,
        responseMimeType: 'application/json'
      }
    });
    const text = res.text?.trim();
    if (!text) return null;
    return JSON.parse(text);
  } catch (err) {
    console.error('[llm] Gemini JSON generation failed, falling back:', err.message);
    return null;
  }
}
