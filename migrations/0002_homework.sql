-- Uyga vazifa natijalari. Keyingi dars: dars VA uyga vazifa kamida 70% bo'lsa ochiladi.
ALTER TABLE progress ADD COLUMN hw_best INTEGER;
ALTER TABLE progress ADD COLUMN hw_total INTEGER;
ALTER TABLE progress ADD COLUMN hw_attempts INTEGER NOT NULL DEFAULT 0;

-- AI ustoz sessiyalari uchun kunlik limit (har foydalanuvchi uchun).
CREATE TABLE IF NOT EXISTS teacher_usage (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
