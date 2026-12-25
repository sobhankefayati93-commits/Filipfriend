# FlipFriend

نسخه‌ی اصلی بازی:
- `index.html` — صفحه‌ی اصلی سایت و رابط گفت‌وگوی جوجی
- `FlipFriend-Mouse-Care-Deluxe-v4.html` — نسخه‌ی اصلی آرشیوی

## هوش مصنوعی با Cloudflare Pages Functions

هوش مصنوعی از همان دامنه‌ی سایت و از مسیر `/api/chat` پاسخ می‌دهد؛ Worker جداگانه لازم نیست.

فایل تابع:
- `functions/api/chat.js`

### تنظیم متغیرها در Cloudflare

در پروژه‌ی **Pages** برو به:

**Settings → Variables and Secrets → Production**

این موارد را اضافه کن:

**Secret**
- `AI_API_KEY` — کلید API سرویس Groq

**Variables**
- `AI_BASE_URL` — `https://api.groq.com/openai/v1`
- `AI_MODEL` — `llama-3.3-70b-versatile`

کلید API فقط باید در Secretهای Cloudflare بماند؛ آن را در HTML، GitHub یا چت قرار نده.

### استقرار

پروژه‌ی Pages باید به مخزن GitHub زیر و شاخه‌ی `main` متصل باشد:

`sobhankefayati93-commits/Filipfriend`

تنظیمات Build:
- Build command: خالی
- Build output directory: `.`
- ریشه‌ی پروژه: ریشه‌ی مخزن

با هر commit روی `main`، Cloudflare Pages باید سایت و پوشه‌ی `functions` را با هم منتشر کند. بعد از ثبت Secretها، یک بار پروژه را دوباره Deploy کن.

### API

- `POST /api/chat` — گفت‌وگو با جوجی
- ورودی: آرایه‌ی `messages` با نقش‌های `user` و `assistant`
- خروجی: `{ "reply": "..." }`

این نسخه فعلاً گفت‌وگوی متنی را فعال می‌کند؛ تولید تصویر و صدا در آن پیاده‌سازی نشده‌اند.
