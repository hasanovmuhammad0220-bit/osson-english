# Osson English

Ingliz tilini butunlay noldan, o'zbek tilida tushuntirib o'rgatadigan veb-ilova (MVP).

- 1-qism "Poydevor": 10 dars. 2-qism "Boshlang'ich grammatika": 6 dars (this/that, there is, can, Present Simple, do/does)
- Har darsda: grammatika (qoida + misollar), 6-10 so'z (rasm, talaffuz, audio), 8 mashq
- Har darsdan keyin uyga vazifa: 10 so'z yodlash (kartochkalar) + 8 mashq, javoblarni server tekshiradi
- Keyingi dars dars VA uyga vazifa kamida 70% bo'lganda ochiladi
- AI ustoz (ElevenLabs agent, o'zbek tilida): grammatikani tushuntiradi, savollarga chat orqali javob beradi
- Mashq turlari: variant tanlash, eshitib tanlash, so'zlardan gap tuzish, inglizcha yozish
- Kirish: hozircha faqat Google (Gmail). Email + parol (`PASSWORD_LOGIN=on`) va Apple ID (`APPLE_LOGIN=on`) kodi tayyor, o'chirilgan
- 10-darsdan keyin har uyga vazifada kamida 20 ta yangi so'z, mashqlar qiyinlashib boradi
- Har bir so'z va grammatika misoli 3D rasm bilan (Microsoft Fluent Emoji 3D, MIT)
- XP, kunlik seriya
- Ma'lumotlarni o'chirish tugmasi

## Texnologiya

| Qism | Tanlov |
| --- | --- |
| Frontend | React 18 + Vite, mobil-birinchi CSS, light/dark |
| Backend | Cloudflare Workers + Hono (`src/worker`) |
| Baza | Cloudflare D1 (SQLite), `migrations/` |
| Kontent | `src/content/course.ts` (darslar kod ichida, server baholaydi) |
| Talaffuz | Brauzer Web Speech API (MVP). Keyin ElevenLabs audio fayllari |

## Ishga tushirish (lokal)

```bash
npm install
npm run build
npm run db:migrate:local
npx wrangler dev          # http://127.0.0.1:8787
```

Frontendni tez o'zgartirish uchun: bir terminalda `npx wrangler dev`, boshqasida `npm run dev` (Vite `/api`ni 8787 ga yo'naltiradi).

## AI ustozni ulash

Agent ElevenLabs'da yaratilgan: `Osson English - Ustoz` (`ELEVENLABS_AGENT_ID` `wrangler.toml`da).
Agent faqat signed URL bilan ishlaydi, shuning uchun serverga API kalit kerak:

```bash
cp .dev.vars.example .dev.vars          # lokal uchun, kalitni shu faylga yozing
npx wrangler secret put ELEVENLABS_API_KEY   # production uchun
```

Kalitni chatga yoki kodga yozmang. Kalit bo'lmasa sayt ishlayveradi, faqat "Ustoz" tugmasi "ulanmagan" deydi.

## Google va Apple bilan kirishni yoqish

Hozir faqat Google yoqilgan. Kalit qo'yilmaguncha saytga kirib bo'lmaydi. Lokal sinov uchun `.dev.vars`ga `PASSWORD_LOGIN=on` yozish mumkin.

- Google: Google Cloud Console > OAuth client (Web). Redirect URI: `https://<domen>/api/auth/google/callback`.
  `npx wrangler secret put GOOGLE_CLIENT_ID` va `GOOGLE_CLIENT_SECRET`.
- Apple: Apple Developer (yiliga $99) > Services ID + Sign in with Apple kaliti. Return URL: `https://<domen>/api/auth/apple/callback`.
  `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` (.p8 fayl matni) ni secret qilib qo'ying.

## 3D rasmlar

Yangi so'zga emoji yozing, uning Fluent nomini `tools/icons3d-names.json`ga qo'shing va `python3 tools/fetch-3d-icons.py` ni ishga tushiring.

## Tekshiruvlar

```bash
npm run typecheck
npm test                  # 40 ta test: kirish, darslar, uyga vazifa, ustoz, kontent
```

## Deploy (hali qilinmagan, egasining ruxsati kerak)

1. `npx wrangler d1 create osson-db` va chiqqan `database_id`ni `wrangler.toml`ga yozing.
2. `npx wrangler d1 migrations apply osson-db --remote`
3. `npx wrangler secret put ELEVENLABS_API_KEY`
4. `npm run build && npx wrangler deploy`

Batafsil: `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/PROGRESS.md`.
