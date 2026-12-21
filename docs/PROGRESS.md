# Progress

## Bajarildi (2026-12-02)

- MVP: 10 dars, 3 mashq turi, mehmon sessiya, XP, seriya, dars ochilishi, profil, ma'lumot o'chirish.
- 16 ta avtomatik test o'tdi; to'liq dars brauzerda (Playwright, 390px telefon) boshidan oxirigacha o'tildi.

## Bajarildi (2026-12-02, 2-bosqich)

- 10 dars chuqurlashtirildi (grammatika + misollar), 6 ta boshlang'ich grammatika darsi qo'shildi (jami 16).
- Har darsga uyga vazifa: 10 so'z yodlash + 8 mashq. Yozma mashq turi qo'shildi.
- ElevenLabs AI ustoz yaratildi va saytga ulandi (matnli chat).
- 26 ta avtomatik test o'tdi; dars + uyga vazifa brauzerda boshidan oxirigacha o'tildi.

## Bajarildi (2026-12-02, 3-bosqich)

- Kirish: email + parol (kamida 8 belgi, ko'rish tugmasi), Google va Apple ID (kalitlar qo'yilganda yoqiladi). Mehmon rejimi olib tashlandi.
- 184 ta 3D rasm: har bir so'z va grammatika misoli.
- 11-16 darslar: uyga vazifada 20 tadan yangi so'z, 10 tadan mashq (uzunroq gaplar).
- 16 dars tekshirildi, 4 ta xato tuzatildi. 40 test o'tdi, brauzerda ro'yxatdan o'tish, chiqish, qayta kirish sinaldi.

## Bajarildi (2026-12-02, 4-bosqich)

- Alifbo: 26 ta rangli harf (rasmsiz), bosganda inglizcha talaffuz, "Hammasini tinglash". 1-darsda alohida bosqich va bosh sahifada alohida sahifa (#/alphabet).
- Ustoz: "Ovoz bilan" (o'zbekcha diktor Akmal, mikrofon) va "Yozish" rejimlari. Ovoz worklet'lari o'z domenimizdan beriladi (qattiq CSP saqlanadi).
- Kirish hozircha faqat Google orqali.

## Bajarildi (2026-12-15)

- 10-darsdan keyin takrorlash testi (r1): 1-qism 25 ta grammatika savoli (1–10-darslar), 2-qism 1–10-darslardagi barcha 105 so'z (har so'zga bitta savol, javobni server tekshiradi). Ikkala qismdan 70% olinsa 11-dars ochiladi. Testga dars raqami berilmaydi.
- Yangi 10 dars (17–26), 2 ta yangi bo'lim: Present Continuous, me / him / them, at / on / in va oylar, some / any, was / were, Past Simple (-ed, noto'g'ri fe'llar, did / didn't), going to. 34 ta yangi 3D rasm.
- 26-darsdan keyin katta takrorlash testi (r3): 1–26-darslar, 56 ta grammatika savoli va barcha 446 so'z (egasining talabi). So'rov hajmi chegarasi 64 KB ga ko'tarildi.
- Allaqachon boshlangan dars yangi bosqich qo'shilganda yopilib qolmaydi.

## Bajarildi (2026-12-21)

- 20-darsdan boshlab har darsda mashqlardan keyin eshitish va yozish qismi (src/content/skills.ts): 20-darsda 4 + 4 ta juda oson, 26-darsda 6 + 6 ta (matn tinglash, diktant, kichik matn yozish). Dars natijasiga (70%) kiradi. Yangi mashq turi: diktant.
- Yozma javobda qisqa va to'liq shakl teng: I'm = I am, didn't = did not.
- Oldin o'tilgan darslar yangi mashqlar qo'shilganda ham o'tilgan bo'lib qoladi.
- can_skip = 1 bo'lgan akkauntda (hozircha faqat egasi) darsning oddiy mashqlarini o'tkazib yuborish mumkin. O'tkazib yuborilgan dars o'tilgan deb belgilanmaydi.

## Keyingi qadamlar

1. GitHub repozitoriyga joylash (egasining ruxsati bilan).
2. Cloudflare'ga deploy (ruxsat bilan) va real telefonda sinov.
3. 40-50 darslardan boshlab yodlash uchun so'zlar sonini o'quvchi o'zi tanlaydi (egasining talabi).
5. Email tasdiqlash va parolni tiklash.
4. ElevenLabs API kalitini Worker secret sifatida qo'yish va ustozni real telefonda sinash.
4. Telegram Login, keyin Telegram Mini App.
5. Validatsiya: 100 foydalanuvchi, 3 darsni tugatish ulushini o'lchash.
