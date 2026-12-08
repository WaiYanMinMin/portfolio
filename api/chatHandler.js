import { SYSTEM_PROMPT } from "./knowledge.js";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-120b";
const MAX_HISTORY = 12;

function normalizeMessages(messages) {
  if (!Array.isArray(messages)) return null;

  const cleaned = messages
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 2000),
    }))
    .slice(-MAX_HISTORY);

  if (!cleaned.length || cleaned[cleaned.length - 1].role !== "user") {
    return null;
  }

  return cleaned;
}

export async function runChat({ apiKey, messages }) {
  if (!apiKey) {
    return {
      status: 500,
      body: { error: "Chat is not configured. Missing GROQ_API_KEY." },
    };
  }

  const history = normalizeMessages(messages);
  if (!history) {
    return {
      status: 400,
      body: { error: "Send a non-empty messages array ending with a user message." },
    };
  }

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.3,
      max_tokens: 700,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "system",
          content:
            "Follow language mirroring and Markdown bullet formatting strictly. For experience/projects/skills lists, never answer in a single paragraph.",
        },
        ...history,
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error("Groq error:", response.status, detail);
    return {
      status: 502,
      body: { error: "The AI service is temporarily unavailable. Please try again." },
    };
  }

  const data = await response.json();
  const reply = data?.choices?.[0]?.message?.content?.trim();

  if (!reply) {
    return {
      status: 502,
      body: { error: "No reply received from the model." },
    };
  }

  return { status: 200, body: { reply } };
}
