# Supabase Database Setup — KaiVeL

Jalankan SQL berikut di Supabase SQL Editor:
https://supabase.com/dashboard → pilih project → SQL Editor

## 1. Buat tabel `bookmarks`

```sql
-- Drop jika mau reset
-- DROP TABLE IF EXISTS bookmarks;

CREATE TABLE IF NOT EXISTS bookmarks (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  manga_id    text NOT NULL,
  title       text NOT NULL DEFAULT '',
  cover       text NOT NULL DEFAULT '',
  created_at  timestamptz DEFAULT now()
);

-- Unique constraint supaya upsert by user_id,manga_id bisa jalan
ALTER TABLE bookmarks
  DROP CONSTRAINT IF EXISTS bookmarks_user_manga_unique;

ALTER TABLE bookmarks
  ADD CONSTRAINT bookmarks_user_manga_unique UNIQUE (user_id, manga_id);

-- RLS
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own bookmarks" ON bookmarks;
CREATE POLICY "Users can manage own bookmarks" ON bookmarks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
```

## 2. Buat tabel `reading_history`

```sql
-- Drop jika mau reset
-- DROP TABLE IF EXISTS reading_history;

CREATE TABLE IF NOT EXISTS reading_history (
  id            uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  manga_id      text NOT NULL,
  chapter_id    text NOT NULL DEFAULT '',
  chapter_name  text NOT NULL DEFAULT '',
  manga_title   text NOT NULL DEFAULT '',
  manga_cover   text NOT NULL DEFAULT '',
  read_at       timestamptz DEFAULT now()
);

-- Unique constraint: 1 record per manga per user (update chapter_id saat baca chapter baru)
ALTER TABLE reading_history
  DROP CONSTRAINT IF EXISTS reading_history_user_manga_unique;

ALTER TABLE reading_history
  ADD CONSTRAINT reading_history_user_manga_unique UNIQUE (user_id, manga_id);

-- RLS
ALTER TABLE reading_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own history" ON reading_history;
CREATE POLICY "Users can manage own history" ON reading_history
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
```

## 3. Buat tabel `profiles` (untuk username & bio)

```sql
CREATE TABLE IF NOT EXISTS profiles (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  username    text,
  bio         text,
  avatar_url  text,
  updated_at  timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own profile" ON profiles;
CREATE POLICY "Users can manage own profile" ON profiles
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
```

---

> Setelah jalankan SQL ini, fitur bookmark, history, dan profile akan berfungsi dengan benar.
