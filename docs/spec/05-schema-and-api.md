# 05 — ساختار دیتابیس، APIها و پوشه‌های پروژه (Schema, API & Structure)

## ۱. مدل‌های دیتابیس (`prisma/schema.prisma`)
- `User`, `CanonicalSkill`, `UserSkill`, `MiniCourse`
- `ExchangeCycle`, `CycleParticipant`, `Session`
- `LedgerEntry`, `ChatRoom`, `ChatMessage`
- `Review`, `UserBadge`

## ۲. نقشه Route Handlerها (`src/app/api/`)
- احراز هویت: `POST /api/auth/register`, `login`, `logout`, `demo-switch` و `GET /api/auth/me`
- بازار و مهارت‌ها: `GET /api/skills/search`, `GET/POST/PATCH/DELETE /api/profile/skills` و `/api/profile/courses`
- پروفایل عمومی و سلامت: `GET /api/users/[studentId]`, `GET /api/inspector/health`
- کشف و چرخه‌ها: `POST /api/matching/discover`, `POST /api/matching/simulate`, `GET /api/cycles/mine`, `POST /api/cycles/propose`, `POST /api/cycles/[id]/accept`, `POST /api/cycles/[id]/simulate-default`
- جلسات و بازخورد: `GET/POST /api/sessions`, `GET/PATCH /api/sessions/[id]`, `POST /api/sessions/[id]/checkin`, `complete`, `autosettle`, `review`
- چت و کیف پول: `GET /api/chat/rooms`, `GET/POST/PATCH /api/chat/[roomId]/messages`, `GET /api/wallet/ledger`, `GET /api/leaderboard`

## ۳. ساختار پوشه‌ها
- `src/components/brand/` — مسکات «روباه زرنگ» و نشان‌های هویتی
- `src/components/three/` — صحنه WebGL سه‌بعدی با Three.js و کارت‌های پرسپکتیو `TiltCard3D`
- `src/components/layout/` — نوار شیشه‌ای/نئوبروتالیست، سایدبار، پنل تغییر دانشجو و بازرس
- `src/components/graph/`, `src/components/gamification/`, `src/components/ui/`
- `src/lib/services/` — `matching`, `ledger`, `gamification`, `anti-abuse`
