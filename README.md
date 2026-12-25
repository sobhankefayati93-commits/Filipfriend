# FlipFriend

نسخه اصلی بازی:
- `FlipFriend-Mouse-Care-Deluxe-v4.html`

## راه‌اندازی هوش مصنوعی روی Cloudflare Workers

فایل‌های backend:
- `worker.js`: درگاه امن ارتباط با API هوش مصنوعی
- `wrangler.toml`: تنظیمات استقرار Worker

### ۱) تنظیمات Worker

در Cloudflare یک Worker با نام `flipfriend-ai` بساز و محتوای `worker.js` را در آن قرار بده.

در بخش **Settings → Variables and Secrets** این موارد را اضافه کن:

**Secret**
- `AI_API_KEY` = کلید API سرویس انتخابی

**Variables**
- `AI_BASE_URL` = نشانی پایه API سازگار با قالب OpenAI
- `AI_MODEL` = نام مدل همان سرویس

نمونه برای Groq:
- `AI_BASE_URL`: `https://api.groq.com/openai/v1`
- `AI_MODEL`: `llama-3.3-70b-versatile`

کلید API را در HTML، GitHub یا چت قرار نده.

### ۲) مسیرهای API

- `GET /api/health` بررسی وضعیت پیکربندی
- `POST /api/chat` گفت‌وگوی هوشمند؛ بدنه JSON شامل `message` و در صورت نیاز `history`
- `POST /api/story` ساخت داستان؛ بدنه JSON شامل `prompt`

نمونه بدنه:
```json
{ "message": "برای موش مریض یک پیام مهربانانه بنویس." }
```

### نکته مهم

این مرحله فقط backend امن متن و داستان را آماده می‌کند. هنوز رابط بازی به Worker وصل نشده است؛ برای اتصال نهایی، نشانی Worker لازم است. صدا و تولید تصویر به سرویس‌ها و مسیرهای جداگانه نیاز دارند.
