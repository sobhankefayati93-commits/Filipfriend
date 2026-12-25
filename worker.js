/**
 * FlipFriend AI Gateway — Cloudflare Worker
 * Required secret: AI_API_KEY
 * Required variables:
 *   AI_BASE_URL  (OpenAI-compatible chat completions URL)
 *   AI_MODEL     (provider model name)
 *
 * Routes:
 *   GET  /api/health
 *   POST /api/chat
 *   POST /api/story
 */

const MAX_BODY_BYTES = 16 * 1024;
const MAX_MESSAGES = 20;
const MAX_TEXT_LENGTH = 4000;

const SYSTEM_PROMPT = `تو دستیار هوشمند بازی کودکانه FlipFriend هستی.
همیشه به فارسی ساده، مهربان، کوتاه و مناسب کودکان پاسخ بده.
محتوا باید امن، آرام و مثبت باشد.
از خشونت، ترساندن، اطلاعات شخصی، محتوای بزرگسالانه و درخواست اطلاعات خصوصی خودداری کن.
داستان فعلی درباره موش بیمار و پروانه پرستار است؛ فضای داستان آرام و مراقبتی باشد.
هیچ‌وقت ادعا نکن کاری را در بازی انجام داده‌ای مگر واقعاً انجام شده باشد.`;

function json(data, status = 200, origin = "*") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "cache-control": "no-store"
    }
  });
}

function getOrigin(request) {
  // Set ALLOWED_ORIGIN in Worker Variables to your exact site origin in production.
  const allowed = request.cf?.colo ? null : null;
  const configured = globalThis.ALLOWED_ORIGIN;
  const incoming = request.headers.get("Origin") || "*";
  if (!configured || configured === "*") return incoming;
  return incoming === configured ? incoming : configured;
}

async function readJson(request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_BODY_BYTES) throw new Error("BODY_TOO_LARGE");
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) throw new Error("BODY_TOO_LARGE");
  return JSON.parse(raw);
}

function cleanText(value, max = MAX_TEXT_LENGTH) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function callModel(env, messages, temperature = 0.7) {
  if (!env.AI_API_KEY) throw new Error("AI_NOT_CONFIGURED");
  if (!env.AI_BASE_URL || !env.AI_MODEL) throw new Error("AI_SETTINGS_MISSING");

  const endpoint = env.AI_BASE_URL.replace(/\/+$/, "");
  const url = endpoint.endsWith("/chat/completions")
    ? endpoint
    : endpoint + "/chat/completions";

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "authorization": "Bearer " + env.AI_API_KEY,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: env.AI_MODEL,
      messages,
      temperature,
      max_tokens: 700
    })
  });

  if (!response.ok) {
    // Never expose provider responses, credentials, or internal diagnostics to children.
    throw new Error("AI_PROVIDER_ERROR");
  }

  const data = await response.json();
  const answer = data?.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) throw new Error("EMPTY_AI_RESPONSE");
  return answer.trim().slice(0, 5000);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "*";

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": origin,
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "86400"
        }
      });
    }

    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({ ok: true, service: "FlipFriend AI", configured: Boolean(env.AI_API_KEY && env.AI_BASE_URL && env.AI_MODEL) }, 200, origin);
    }

    if (url.pathname !== "/api/chat" && url.pathname !== "/api/story") {
      return json({ error: "مسیر پیدا نشد." }, 404, origin);
    }

    if (request.method !== "POST") {
      return json({ error: "این درخواست پشتیبانی نمی‌شود." }, 405, origin);
    }

    try {
      const body = await readJson(request);
      const userText = cleanText(body?.message || body?.prompt);
      if (!userText) return json({ error: "پیام خالی است." }, 400, origin);

      let messages;
      if (url.pathname === "/api/story") {
        messages = [
          { role: "system", content: SYSTEM_PROMPT + "\nیک داستان کوتاه و شیرین کودکانه با شروع، اتفاق و پایان بنویس. داستان را در ۳ تا ۵ بند و بدون ترس یا خشونت بنویس." },
          { role: "user", content: userText }
        ];
      } else {
        const history = Array.isArray(body?.history) ? body.history.slice(-MAX_MESSAGES) : [];
        const safeHistory = history
          .filter(item => item && ["user", "assistant"].includes(item.role))
          .map(item => ({ role: item.role, content: cleanText(item.content, 1500) }))
          .filter(item => item.content);
        messages = [
          { role: "system", content: SYSTEM_PROMPT },
          ...safeHistory,
          { role: "user", content: userText }
        ];
      }

      const answer = await callModel(env, messages);
      return json({ ok: true, answer }, 200, origin);
    } catch (error) {
      const code = error?.message;
      if (code === "BODY_TOO_LARGE") return json({ error: "پیام خیلی طولانی است." }, 413, origin);
      if (code === "AI_NOT_CONFIGURED" || code === "AI_SETTINGS_MISSING") {
        return json({ error: "اتصال هوش مصنوعی هنوز در تنظیمات Cloudflare کامل نشده است." }, 503, origin);
      }
      return json({ error: "الان نتونستم جواب بگیرم؛ کمی بعد دوباره امتحان کن." }, 502, origin);
    }
  }
};
