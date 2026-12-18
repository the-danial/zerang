# زرنگ (Zerang)

**پلتفرم هوشمند بانک زمان و تبادل مهارت زنجیره‌ای ویژه دانشجویان**  
*Smart University Time-Banking & 3D Multi-Hop Skill-Exchange Platform*

---

## معرفی پروژه (Persian)

**زرنگ (Zerang)** یک پلتفرم بدون پول (Time-Banking) و الگوریتم‌محور برای تبادل مهارت بین دانشجویان است. هر دانشجو با تدریس مهارت‌های خود، **اعتبار زمان (Time Credit)** و **امتیاز تجربه (XP)** دریافت می‌کند و از همان اعتبار برای یادگیری مهارت‌های دیگران استفاده می‌کند.

### ویژگی‌های کلیدی
- **لندینگ‌پیج سه‌بعدی تعاملی (Three.js WebGL + Tilt 3D):** گره تبادل مهارت سه‌بعدی با امکان چرخش فضایی، مسکات هندسی «روباه زرنگ» و طراحی ترکیبی Neo-Brutalist + Swiss Bento.
- **موتور کشف زنجیره (Cycle Matcher):** الگوریتم گراف DFS وزن‌دار (تا طول ۴) برای کشف حلقه‌های هوشمند ۲ تا ۴ نفره (`علی → سارا → رضا → علی`) بر اساس تطبیق مهارت، هم‌پوشانی زمان آزاد، امتیاز اعتماد و هم‌سطحی.
- **حسابداری دوطرفه و Escrow اتمیک:** ثبت تمام جابه‌جایی‌های اعتبار در دفترکل تغییرناپذیر (`LedgerEntry`) با `idempotencyKey` یکتا، تسویه مستقل در سطح هر جلسه و بازگشت خودکار امانت در صورت بدقولی یک عضو.
- **خط اعتبار شروع (Starter Overdraft):** سقف اعتبار `-1.0` ساعت برای رفع بن‌بست شروع سرد دانشجویان جدید + پشتیبانی از مینی‌جلسات ۳۰ دقیقه‌ای (`0.5`) و ۶۰ دقیقه‌ای (`1.0`).
- **تاکسونومی استاندارد فارسی/انگلیسی:** جستجوی آنی روی مترادف‌ها (مثلاً جستجوی `"Photoshop"` یا `"ادیت عکس"` به «طراحی پوستر و فتوشاپ» می‌رسد).
- **اتاق جلسه هوشمند و گیمیفیکیشن:** کد چک‌این ۶ رقمی OTP، تایمر دایره‌ای پومودورو، دستور جلسه مشترک، بازخورد همتایان، شبیه‌سازی آزادسازی خودکار ۷۲ ساعته، نشان‌ها با Confetti و پاسپورت دیجیتال با QR Code.

### اجرای سریع محلی (یک دستور)

```bash
npm install && npx prisma generate && npx prisma db push && npm run db:seed && npm run dev
```

سپس مرورگر را روی `http://localhost:3000` باز کنید.

### حساب‌های آماده دمو
تمام ۶ دانشجوی نمونه با رمز عبور **`123456`** قابل ورود هستند (یا از پنل شناور **«حالت دمو: تغییر دانشجو»** در گوشه صفحه با یک کلیک جابه‌جا شوید):

| شماره دانشجویی | نام | مهارت تدریس | نیاز یادگیری |
|---|---|---|---|
| `40110001` | علی رضایی | پایتون، طراحی وب | عکاسی پرتره |
| `40110002` | سارا محمدی | طراحی پوستر و فتوشاپ | پایتون |
| `40110003` | رضا کریمی | عکاسی پرتره، مدل‌سازی سه‌بعدی | طراحی پوستر و فتوشاپ |
| `40110004` | مریم حسینی | مکالمه آیلتس، نگارش رزومه | اکسل پیشرفته |
| `40110005` | امیر نادری | اکسل پیشرفته، فن بیان و ارائه | طراحی UI/UX |
| `40110006` | نگار شریفی | طراحی UI/UX، نواختن گیتار | مکالمه آیلتس |

---

## English Overview & Deployment

### Tech Stack
- **Framework:** Next.js 15 (App Router) + TypeScript (Strict)
- **3D & Motion:** Three.js (`three`) interactive WebGL scene + CSS 3D Perspective Tilt + Framer Motion + React Flow (`@xyflow/react`)
- **Database:** SQLite (local default) via Prisma ORM (`prisma/schema.prisma` is PostgreSQL-ready)
- **Styling:** Tailwind CSS v4 (full RTL + Light/Obsidian Dark theme)
- **Validation & State:** Zod + TanStack Query + HTTP-only JWT sessions (`jose` + `bcryptjs`)

### Local Setup

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

### Verification Commands

```bash
npx tsc --noEmit
npx tsx scripts/verify-ledger.ts
npm run lint
npm run build
```

### Deployment Notes (GitHub / Vercel / Render)
1. **GitHub:** `.gitignore` excludes `node_modules`, `.next`, `.env`, `.claude/`, and `prisma/dev.db`.
2. **Automatic Prisma Engine Selection:** `scripts/prisma-prepare.mjs` automatically uses `prisma/schema.postgres.prisma` when `DATABASE_URL` starts with `postgres://` or `postgresql://`, and `prisma/schema.prisma` (SQLite) locally.
3. **Vercel (with Neon / Vercel Postgres / Supabase):**
   - Import the `zerang` GitHub repository in Vercel (Root Directory `.` — `vercel.json` is included).
   - Set environment variables:
     - `DATABASE_URL="postgresql://..."`
     - `AUTH_SECRET="<strong-random-32+-char-secret>"`
     - `COOKIE_SECURE="true"`
   - Push schema & seed the Postgres database once:
     ```bash
     npm run db:push:pg && npm run db:seed
     ```
4. **Render (`render.yaml` Blueprint):**
   - Connect the `zerang` repo on Render using Blueprint — `render.yaml` provisions the web service, managed Postgres database, health check (`/api/health`), schema push, and demo seed automatically.
