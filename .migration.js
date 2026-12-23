const https = require('https')

require('dotenv').config({ path: '.env.local' })

const PROJECT_URL = process.env.SUPABASE_PROJECT_URL || (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/^https?:\/\//, '')
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY

if (!PROJECT_URL || !SERVICE_KEY) {
  console.error('Set SUPABASE_PROJECT_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

const SQL = `
-- BOOKMARKS TABLE
CREATE TABLE IF NOT EXISTS bookmarks (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  manga_id   text NOT NULL,
  title      text NOT NULL DEFAULT '',
  cover      text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE bookmarks DROP CONSTRAINT IF EXISTS bookmarks_user_manga_unique;
ALTER TABLE bookmarks ADD CONSTRAINT bookmarks_user_manga_unique UNIQUE (user_id, manga_id);
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own bookmarks" ON bookmarks;
CREATE POLICY "Users can manage own bookmarks" ON bookmarks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- READING HISTORY TABLE
CREATE TABLE IF NOT EXISTS reading_history (
  id           uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  manga_id     text NOT NULL,
  chapter_id   text NOT NULL DEFAULT '',
  chapter_name text NOT NULL DEFAULT '',
  manga_title  text NOT NULL DEFAULT '',
  manga_cover  text NOT NULL DEFAULT '',
  read_at      timestamptz DEFAULT now()
);

ALTER TABLE reading_history DROP CONSTRAINT IF EXISTS reading_history_user_manga_unique;
ALTER TABLE reading_history ADD CONSTRAINT reading_history_user_manga_unique UNIQUE (user_id, manga_id);
ALTER TABLE reading_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own history" ON reading_history;
CREATE POLICY "Users can manage own history" ON reading_history
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- PROFILES TABLE
CREATE TABLE IF NOT EXISTS profiles (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  username   text,
  bio        text,
  avatar_url text,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own profile" ON profiles;
CREATE POLICY "Users can manage own profile" ON profiles
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
`

function request(path, method, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null
    const options = {
      hostname: PROJECT_URL,
      path,
      method,
      headers: {
        'apikey': SERVICE_KEY,
        'Authorization': `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {})
      }
    }
    const req = https.request(options, res => {
      let raw = ''
      res.on('data', c => raw += c)
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }) }
        catch { resolve({ status: res.statusCode, body: raw }) }
      })
    })
    req.on('error', reject)
    if (data) req.write(data)
    req.end()
  })
}

async function main() {
  console.log('Running SQL migration via Supabase...')
  
  // Try management API first
  const res = await request('/rest/v1/rpc/exec_sql', 'POST', { sql: SQL })
  console.log('Status:', res.status)
  console.log('Response:', JSON.stringify(res.body, null, 2))
  
  if (res.status === 404) {
    console.log('\nexec_sql not available. Trying pg endpoint...')
    // Try alternative endpoint
    const res2 = await request('/pg/query', 'POST', { query: SQL })
    console.log('Status:', res2.status)
    console.log('Response:', JSON.stringify(res2.body, null, 2))
  }
}

main().catch(console.error)
