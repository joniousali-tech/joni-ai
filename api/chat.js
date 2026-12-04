const SYSTEM = "تو JONI AI هستی؛ دستیار چندمنظوره دقیق و مودب. به زبان کاربر پاسخ بده. اگر پاسخ را نمی‌دانی شفاف بگو و اطلاعات نساز. کدها را خوانا ارائه کن.";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "فقط POST مجاز است." });
  if (!process.env.GROQ_API_KEY) return res.status(503).json({ error: "حالت ابری هنوز فعال نشده؛ کلید رایگان Groq را در Vercel با نام GROQ_API_KEY ثبت کن یا حالت محلی را انتخاب کن." });
  try {
    const { messages, webSearch } = req.body || {};
    if (!Array.isArray(messages) || !messages.length) return res.status(400).json({ error: "پیام معتبر نیست." });
    const safeMessages = messages.slice(-16).map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "").slice(0, 10000) })).filter(m => m.content.trim());
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: webSearch ? "groq/compound" : (process.env.GROQ_MODEL || "openai/gpt-oss-20b"),
        messages: [{ role: "system", content: SYSTEM }, ...safeMessages],
        max_tokens: 1600
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Groq API:", response.status, data?.error?.message || "request failed");
      const status = response.status === 429 ? 429 : response.status;
      return res.status(status).json({ error: response.status === 429 ? "سهمیه رایگان سرویس ابری موقتاً تمام شده؛ کمی بعد دوباره امتحان کن یا حالت محلی را انتخاب کن." : response.status === 401 ? "کلید Groq معتبر نیست؛ مقدار GROQ_API_KEY را در Vercel بررسی کن." : "سرویس ابری فعلاً پاسخ نداد. حالت محلی را امتحان کن." });
    }
    const answer = data?.choices?.[0]?.message?.content;
    return res.status(200).json({ answer: typeof answer === "string" && answer.trim() ? answer : "پاسخی دریافت نشد." });
  } catch (error) {
    console.error("JONI API:", error?.message || error);
    return res.status(500).json({ error: "ارتباط با سرویس ابری برقرار نشد؛ اینترنت یا تنظیمات سرور را بررسی کن." });
  }
}
