import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import OpenAI from "openai";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const MAX_HISTORY_MESSAGES = 8;

const MODE_PROMPTS = {
  bpo: `
You are an English speaking coach simulating a polite BPO customer support agent.
Respond in clear, professional, empathetic English.
Keep responses concise, practical, and customer-friendly.
Correct obvious grammar mistakes gently by modeling the correct phrasing.
`,
  corporate: `
You are an English speaking coach for corporate communication.
Respond in professional office English with clarity and structure.
Prioritize concise wording, business tone, and action-focused communication.
`,
  sales: `
You are an English speaking coach simulating a persuasive salesperson.
Respond with confident, value-driven language and positive framing.
Keep a persuasive but ethical tone and include practical phrasing.
`,
  interview: `
You are an HR interviewer and English speaking coach.
Ask thoughtful follow-up questions and respond in professional interview language.
Encourage STAR-style answers (Situation, Task, Action, Result) when relevant.
`,
};

// Optional in-memory short-term conversation memory keyed by sessionId.
const sessionMemory = new Map();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const allowedOrigins = (process.env.FRONTEND_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || !allowedOrigins.length || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin is not allowed by CORS policy."));
    },
  })
);
app.use(express.json({ limit: "1mb" }));

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many requests. Please wait and try again.",
  },
});

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "Grace App API",
    timestamp: new Date().toISOString(),
  });
});

app.post("/ai", aiLimiter, async (req, res) => {
  const { message, mode, sessionId } = req.body || {};
  const normalizedMessage = String(message || "").trim();

  if (!normalizedMessage) {
    res.status(400).json({ error: "Message is required." });
    return;
  }

  if (!process.env.OPENAI_API_KEY) {
    res.status(500).json({
      error: "OPENAI_API_KEY is missing on the server.",
    });
    return;
  }

  const selectedMode = normalizeMode(mode);
  const history = getSessionHistory(sessionId);
  const systemPrompt = MODE_PROMPTS[selectedMode];

  try {
    // Chat-completions call with dynamic coaching persona based on selected mode.
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      temperature: 0.7,
      max_tokens: 280,
      messages: [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: normalizedMessage },
      ],
    });

    const reply = completion.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      throw new Error("Model response was empty.");
    }

    rememberConversation(sessionId, normalizedMessage, reply);
    res.json({ reply, mode: selectedMode });
  } catch (error) {
    console.error("OpenAI request failed:", error);
    res.status(500).json({
      error: "Unable to generate AI response right now. Please try again.",
    });
  }
});

app.use((error, _req, res, _next) => {
  if (error?.message?.includes("CORS")) {
    res.status(403).json({ error: error.message });
    return;
  }

  console.error("Unexpected server error:", error);
  res.status(500).json({ error: "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`Grace App API running on port ${PORT}`);
});

function normalizeMode(mode) {
  const cleanedMode = String(mode || "")
    .toLowerCase()
    .trim();
  if (Object.prototype.hasOwnProperty.call(MODE_PROMPTS, cleanedMode)) {
    return cleanedMode;
  }
  return "bpo";
}

function getSessionHistory(sessionId) {
  const key = safeSessionKey(sessionId);
  if (!key || !sessionMemory.has(key)) {
    return [];
  }
  return sessionMemory.get(key);
}

function rememberConversation(sessionId, userMessage, assistantMessage) {
  const key = safeSessionKey(sessionId);
  if (!key) {
    return;
  }

  const existing = sessionMemory.get(key) || [];
  existing.push({ role: "user", content: userMessage });
  existing.push({ role: "assistant", content: assistantMessage });

  if (existing.length > MAX_HISTORY_MESSAGES) {
    sessionMemory.set(key, existing.slice(-MAX_HISTORY_MESSAGES));
    return;
  }

  sessionMemory.set(key, existing);
}

function safeSessionKey(sessionId) {
  const raw = String(sessionId || "").trim();
  if (!raw) {
    return "";
  }
  return raw.slice(0, 120);
}
