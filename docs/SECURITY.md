# Xavfsizlik

## Tekshirilgan (avtomatik testlar bilan)

- Sessiya cookie: HttpOnly, Secure (https'da), SameSite=Lax, token bazada faqat xesh.
- Himoyalangan yo'llar sessiyasiz 401; soxta token 401.
- Boshqa foydalanuvchi progressini ko'rib bo'lmaydi (har so'rov sessiya egasi bo'yicha).
- Yopiq darsni olish yoki yuborish 403.
- Ball server tomonda hisoblanadi, mijoz yuborgan ballga ishonilmaydi.
- Boshqa domendan (Origin) yozish so'rovlari 403 (CSRF himoyasi).
- Sessiya yaratishda rate limit (IP xeshi bo'yicha 20/soat).
- Noto'g'ri JSON, katta body (16 KB dan ortiq), noto'g'ri ism rad etiladi.
- Xavfsizlik headerlari (CSP, nosniff, frame-ancestors none) API va statik fayllarda (`public/_headers`), lokal serverda tekshirildi.
- Uyga vazifa javoblari mijozga yuborilmaydi, server baholaydi.
- AI ustoz: API kalit faqat serverda; agent signed URL talab qiladi; foydalanuvchiga kuniga 15 sessiya, agentga kuniga 300 suhbat limiti (kredit sarfini cheklash).
- Ustoz prompti: faqat ingliz tili mavzusi, shaxsiy ma'lumot so'ramaydi, bolalar uchun odobli.
- `npm audit --omit=dev`: tekshirish kerak (yangi @elevenlabs/client qo'shildi).

## Ochiq masalalar

- Dev vositalarida (wrangler 3, vitest 2, vite 5) `npm audit` ogohlantirishlari bor. Ular saytga kirmaydi, lekin yangi versiyalarga o'tish kerak (versiyalar orasida bog'liqlik ziddiyati bor).
- Mehmon akkaunt brauzer cookie'siga bog'liq: cookie o'chsa progress yo'qoladi. Telegram Login bilan hal qilinadi.
- O'zbekiston shaxsiy ma'lumotlar qonuni (mahalliy saqlash talabi) huquqiy tekshiruvdan o'tmagan. Hozir shaxsiy ma'lumot yig'ilmaydi, ism ixtiyoriy.
- Ustoz bilan haqiqiy brauzer suhbati shu muhitda sinalmadi (tarmoq ElevenLabs'ni bloklaydi); agent o'zi ElevenLabs testlarida tekshirildi.
- DAST, pentest va production konfiguratsiyasi tekshirilmagan (deploy qilinmagan).

## Kirish tizimi (2026-12-02)

- Parol: PBKDF2-SHA256, 100 000 iteratsiya, 16 baytlik tuz. Ochiq parol hech qayerda saqlanmaydi va loglanmaydi.
- Sessiya: 32 baytlik tasodifiy token, HttpOnly + Secure + SameSite=Lax cookie, bazada faqat SHA-256 xeshi, 30 kun muddat, chiqishda serverdan o'chiriladi.
- Urinishlar limiti: kirish IP bo'yicha soatiga 30, email bo'yicha soatiga 10; ro'yxatdan o'tish IP bo'yicha soatiga 10.
- Noto'g'ri parol va mavjud bo'lmagan email bir xil javob oladi; topilmagan foydalanuvchi uchun ham xesh hisoblanadi.
- Google/Apple: state cookie (login CSRF himoyasi), Google uchun PKCE, id_token'da iss/aud/exp tekshiruvi, client secret faqat serverda.
- Google email'i parol bilan ro'yxatdan o'tgan akkauntga avtomatik bog'lanmaydi.
- Qolgan xavf: email tasdiqlanmaydi (xat yuborish xizmati yo'q), parolni tiklash hali yo'q. Ishga tushirishdan oldin qo'shish kerak.
