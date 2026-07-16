# ATLAS Brain Live

Готовий проєкт для GitHub + Vercel + Supabase + OpenAI.

## Реально працює
- створення публічних паспортів можливостей;
- персональне посилання та QR-код;
- спільна база Supabase;
- Atlas Brain через серверну функцію Vercel;
- аналіз запиту природною мовою;
- підбір людей із бази;
- побудова кроків рішення;
- показ відсутніх ланок;
- збереження запитів у базі.

## 1. Supabase
1. Створіть новий проєкт.
2. Відкрийте SQL Editor.
3. Вставте весь вміст `supabase.sql` і натисніть Run.
4. У Project Settings → API скопіюйте:
   - Project URL
   - anon public key
   - service_role key (секретний).

## 2. OpenAI
Створіть API key у платформі OpenAI. Не вставляйте його у файли фронтенду.

## 3. Vercel
Завантажте цю папку у GitHub та імпортуйте репозиторій у Vercel.
У Settings → Environment Variables додайте:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`
- `OPENAI_MODEL` = `gpt-4.1-mini`

Після додавання змінних натисніть Redeploy.

## Локально
Фронтенд запускається:
```bash
npm install
npm run dev
```
Серверна `/api/brain` найзручніше тестується через Vercel CLI або після Deploy.

## Важливо
`SUPABASE_SERVICE_ROLE_KEY` і `OPENAI_API_KEY` мають бути лише в Environment Variables Vercel.
Не публікуйте їх у GitHub.
