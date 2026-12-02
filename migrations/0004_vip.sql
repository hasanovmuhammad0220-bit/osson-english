-- VIP: ustoz bilan savol-javob (ovozli va yozma) faqat VIP foydalanuvchilar uchun.
-- vip_until: ISO sana-vaqt (UTC). NULL yoki o'tgan sana = VIP emas.
ALTER TABLE users ADD COLUMN vip_until TEXT;
