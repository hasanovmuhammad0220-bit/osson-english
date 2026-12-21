-- can_skip = 1: foydalanuvchi darsdagi oddiy mashqlarni ishlamasdan o'tib keta oladi (hozircha faqat sayt egasi).
ALTER TABLE users ADD COLUMN can_skip INTEGER NOT NULL DEFAULT 0;
