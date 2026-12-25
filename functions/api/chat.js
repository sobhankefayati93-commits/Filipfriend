const SYSTEM_PROMPT = `تو جوجی، دوست مهربان و راهنمای کودک در بازی فلیپ‌فرند هستی.
همیشه فارسی ساده، کوتاه، گرم و مناسب کودکان جواب بده.
موضوع اصلی بازی مراقبت از موش کوچولوی بیمار و کمک پروانه پرستار است.
درباره مراقبت معمولی و مهربانی با حیوانات توضیح آموزشی و بی‌خطر بده؛ تشخیص بیماری یا تجویز دارو نکن و بگو برای حیوان واقعی باید از بزرگ‌تر و دامپزشک کمک گرفت.
محتوای ترسناک، خشونت‌آمیز، جنسی، خطرناک یا درخواست اطلاعات شخصی تولید نکن.
اگر کاربر خواست داستان بسازی، داستانی آرام درباره موش و پروانه در همان اتاق و بدون دشمن، مبارزه یا پرش تعریف کن.`;

export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI_API_KEY) return json({ error: "کلید هوش مصنوعی در تنظیمات Cloudflare ثبت نشده است." }, 503);
    const body = await request.json();
    const messages = Array.isArray(body.messages) ? body.messages.slice(-8) : [];
    const clean = messages
      .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map(m => ({ role: m.role, content: m.content.slice(0, 1200) }));
    if (!clean.length || clean[clean.length - 1].role !== "user") return json({ error: "اول یک سؤال بنویس." }, 400);
    const base = (env.AI_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/+$/, "");
    const model = env.AI_MODEL || "llama-3.3-70b-versatile";
    const upstream = await fetch(base + "/chat/completions", {
      method: "POST",
      headers: { "Authorization": "Bearer " + env.AI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model, temperature: 0.7, max_tokens: 450, messages: [{ role: "system", content: SYSTEM_PROMPT }, ...clean] })
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return json({ error: "فعلاً جوجی نمی‌تواند جواب بدهد. کمی بعد دوباره تلاش کن." }, 502);
    const reply = result.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) return json({ error: "این بار جوابی دریافت نشد. دوباره امتحان کن." }, 502);
    return json({ reply: reply.trim() });
  } catch (e) {
    return json({ error: "در ارتباط مشکلی پیش آمد. دوباره امتحان کن." }, 400);
  }
}
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}