# Arxitektura

Bitta Cloudflare Worker: `/api/*` so'rovlari Hono ilovasiga, qolgan hammasi `dist/` statik fayllariga (SPA).

## API

| Metod | Yo'l | Vazifa |
| --- | --- | --- |
| GET | /api/health | Holat |
| POST | /api/session | Mehmon akkaunt yaratish yoki mavjudini qaytarish (IP bo'yicha 20/soat limit) |
| GET | /api/me | Foydalanuvchi (ism, XP, seriya) |
| PATCH | /api/me | Ismni o'zgartirish (0-30 belgi) |
| DELETE | /api/me | Barcha ma'lumotni o'chirish |
| GET | /api/course | Bo'limlar va darslar holati (ochiq / yopiq / o'tilgan) |
| GET | /api/lessons/:id | Dars kontenti (faqat ochiq bo'lsa) |
| POST | /api/lessons/:id/submit | Javoblarni server baholaydi, XP, seriya |
| GET | /api/lessons/:id/homework | Uyga vazifa (dars o'tilgandan keyin), javoblarsiz |
| POST | /api/lessons/:id/homework/submit | Uyga vazifani server baholaydi, keyingi dars |
| POST | /api/teacher/session | AI ustoz uchun bir martalik signed URL + dars konteksti (kuniga 15 ta) |

## Qoidalar

- Keyingi dars oldingi dars VA uning uyga vazifasi kamida 70% bo'lsa ochiladi.
- Uyga vazifa savollari javobsiz yuboriladi; natijada to'g'ri javoblar ko'rsatiladi.
- XP: birinchi o'tishda har to'g'ri javob 10, takrorlashda 2. O'tmagan urinishda 0.
- Seriya Toshkent vaqti (UTC+5) bo'yicha hisoblanadi.

## Baza

`users` (token faqat SHA-256 xeshi), `progress` (dars va uyga vazifa natijalari), `teacher_usage` (kunlik ustoz limiti), `rate_limits`.

## Qarorlar

- Mehmon akkaunt: validatsiya bosqichida shaxsiy ma'lumot yig'masdan boshlash. Keyin Telegram Login qo'shiladi.
- Kontent kod ichida: 10 dars uchun admin panel shart emas; server javoblarni o'zi baholashi uchun ham qulay.
- Audio: hozir brauzer ovozi (bepul). Sifatli ovoz uchun ElevenLabs bilan oldindan fayl yaratib R2'ga joylash rejada.
- Dizayn va tuzilma umumiy namunalardan ilhomlangan (yo'l ko'rinishidagi darslar, qisqa dars, seriya), lekin kod, matn va dizayn original.

## AI ustoz

- ElevenLabs Conversational AI agent, til: o'zbek, ovoz: o'zbekcha erkak ovozi, matnli chat rejimi.
- Agent `enable_auth` bilan yopiq: faqat bizning server bergan signed URL bilan ulanadi. API kalit faqat Worker secret'da.
- Dars konteksti (mavzu, grammatika, so'zlar) dynamic variables orqali uzatiladi.
- Cheklovlar: agentda kuniga 300 suhbat, bir vaqtda 5 ta, suhbatlar 30 kun saqlanadi; saytda har foydalanuvchiga kuniga 15 sessiya.
- ElevenLabs SDK faqat ustoz oynasi ochilganda yuklanadi (asosiy sahifa ~54 KB gzip).
- Agent testlari (ElevenLabs'da): a/an grammatikasini o'zbekcha tushuntirish va uyga vazifa javobini bermaslik, 4/4 o'tdi.
