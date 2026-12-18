# 03 — قوانین مهندسی ضدباگ هسته (Core Anti-Bug Engineering Rules)

تمامی ۷ قانون زیر در لایه سرویس (`src/lib/services/`) و Route Handlerها به‌صورت دقیق پیاده‌سازی می‌شوند:

1. **Atomic Leg Settlement + Escrow:**
   - زنجیره موتور هماهنگی است؛ اما تسویه در سطح هر جلسه (Leg) به‌شکل مستقل انجام می‌شود.
   - هنگام پذیرش نهایی چرخه توسط همه اعضا، اعتبار یال‌ها به‌صورت اتمیک با مکانیزم Rollback در `ESCROW` قفل می‌شود.
   - با تکمیل هر یال، اعتبار از `ESCROW` گیرنده به `AVAILABLE` مدرس آزاد می‌شود.
   - در سناریوی بدقولی (`DEGRADED`)، جلسات `COMPLETED` دست‌نخورده می‌مانند و امانت تمام یال‌های باز به صاحبانشان برمی‌گردد.

2. **Skill Tiers:**
   - `Tier 1 (عمومی) = 1.0x`، `Tier 2 (تخصصی) = 1.25x`، `Tier 3 (پیشرفته) = 1.5x`.
   - فعال‌سازی تدریس `Tier 3` نیازمند حداقل ۳ جلسه موفق و میانگین امتیاز اعتماد ۴.۵+ است.

3. **Canonical Skill Taxonomy + Weighted Graph Matching:**
   - اتصال تمام مهارت‌ها به `CanonicalSkill` با مترادف‌های دوزبانه (`aliasesJson`).
   - الگوریتم Bounded DFS جهت‌دار تا طول ۴ با فرمول امتیازدهی:
     `Score(u→v) = 0.45 * SkillMatch + 0.25 * TimeOverlap + 0.20 * TrustNormalized + 0.10 * TierParity`
   - حذف تکراری چرخه‌ها صرفاً با چرخش جهت‌دار (`rotateKey` بدون معکوس کردن یال‌ها).

4. **Double-Entry Immutable Ledger:**
   - موجودی از تجمیع `LedgerEntry` خوانده می‌شود و هر عملیات با `idempotencyKey` یکتا درون `prisma.$transaction` ثبت می‌گردد.

5. **Starter Overdraft + Micro-Sessions:**
   - سقف اعتبار شروع `-1.0` ساعت و پشتیبانی از جلسات ۳۰ دقیقه‌ای (`0.5`) و ۶۰ دقیقه‌ای (`1.0`).

6. **Unique-Peer Anti-Farming:**
   - امتیاز اعتماد و رتبه لیدربورد فقط از نظرات همتایان متمایز (`isUniquePeerCounted`) محاسبه می‌شوند.

7. **6-Digit Start OTP + 72h Auto-Release:**
   - تولید کد تصادفی رمزنگاری‌شده (`crypto.randomInt`)، چک‌این مدرس، و قابلیت شبیه‌سازی آزادسازی خودکار ۷۲ ساعته برای ارائه دمو.
