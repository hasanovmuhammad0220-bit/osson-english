# Osson English: noldan o'rnatish

Bu qo'llanma saytni o'z kompyuteringizdan Cloudflare'ga chiqarish uchun. Hamma kalitlar faqat
`npx wrangler secret put ...` orqali qo'yiladi. Ularni kodga, chatga yoki GitHub'ga yozmang.

## 1. Kerakli narsalar (hammasi bepul, Apple'dan tashqari)

| Nima | Qayerdan | Narxi |
|---|---|---|
| Node.js 20+ | nodejs.org | bepul |
| Cloudflare akkaunti | dash.cloudflare.com | bepul (Workers Free, D1 Free) |
| Google OAuth kaliti | console.cloud.google.com | bepul |
| ElevenLabs API kaliti | elevenlabs.io > Developers > API Keys | tarifingiz bo'yicha |
| Domen (ixtiyoriy) | istalgan registrator | ~$10/yil |

## 2. Loyihani tayyorlash

```bash
cd osson-english
npm install
npx wrangler login                 # brauzer ochiladi, Cloudflare'ga kirasiz
npx wrangler d1 create osson-db    # chiqqan database_id ni wrangler.toml ga yozing
npx wrangler d1 migrations apply osson-db --remote
npm run build
npx wrangler deploy                # sayt manzili chiqadi: https://osson-english.<sizning-nom>.workers.dev
```

## 3. Kalitlar qayerga qo'yiladi

Hammasi bitta joyga: Cloudflare Worker secret'lari. Har bir buyruq kalitni so'raydi, siz uni terminalga joylaysiz.

| Kalit | Buyruq | Qayerdan olinadi |
|---|---|---|
| ElevenLabs | `npx wrangler secret put ELEVENLABS_API_KEY` | elevenlabs.io > Developers > API Keys > Create. Ruxsat: faqat "Conversational AI" (Agents) |
| Google Client ID | `npx wrangler secret put GOOGLE_CLIENT_ID` | 4-bo'limga qarang |
| Google Client Secret | `npx wrangler secret put GOOGLE_CLIENT_SECRET` | 4-bo'limga qarang |
| Gemini (yozma ustoz) | `npx wrangler secret put GEMINI_API_KEY` | aistudio.google.com > Get API key > Create API key |

`ELEVENLABS_AGENT_ID` maxfiy emas, u `wrangler.toml` ichida allaqachon yozilgan.
Secret qo'yilgandan keyin qayta deploy shart emas, u darhol ishlaydi.

## 4. Google bilan kirish kaliti

1. console.cloud.google.com > yangi loyiha: "Osson English".
2. "APIs & Services" > "OAuth consent screen": External, ilova nomi, support email.
3. "Credentials" > "Create credentials" > "OAuth client ID" > "Web application".
4. "Authorized redirect URIs" ga saytingiz manzilini yozing:
   `https://osson-english.<sizning-nom>.workers.dev/api/auth/google/callback`
   (domen ulasangiz, uning manzilini ham qo'shing).
5. Chiqqan Client ID va Client Secret ni 3-bo'limdagi buyruqlar bilan qo'ying.

## 5. Tekshirish

- Saytni oching, "Google bilan kirish" tugmasini bosing.
- 1-darsda alifbo va grammatikani ko'ring, "Ustoz" tugmasini bosib ovozli suhbatni sinang.
- Muammo bo'lsa: `npx wrangler tail` jonli loglarni ko'rsatadi (kalitlar logga yozilmaydi).

## Lokal ishga tushirish (ixtiyoriy)

`.dev.vars.example` ni `.dev.vars` deb nusxalang, kalitlarni shu faylga yozing (u Git'ga kirmaydi).
`PASSWORD_LOGIN=on` qo'ysangiz, Google kalitisiz ham email + parol bilan kirib sinash mumkin.

```bash
npm run db:migrate:local
npm run preview
```

## VIP (ustoz bilan savol-javob)

Ustoz (ovozli ElevenLabs va yozma Gemini) faqat VIP foydalanuvchilarga ochiq. To'lov tizimi ulanmaguncha VIP qo'lda beriladi
(Cloudflare > D1 > osson-db > Console):

```sql
UPDATE users SET vip_until = '2027-01-31T00:00:00Z' WHERE email = 'talaba@gmail.com';
```

VIP'ni olib tashlash: `UPDATE users SET vip_until = NULL WHERE email = '...';`

## Mashqlarni o'tkazib yuborish

`can_skip = 1` bo'lgan foydalanuvchida darsning oddiy mashqlarida "Mashqlarni o'tkazib yuborish" tugmasi chiqadi (testlarda yo'q):

```sql
UPDATE users SET can_skip = 1 WHERE email = 'egasi@gmail.com';
```
