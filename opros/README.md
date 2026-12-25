# Опросник для проекта электрощита — страница сайта JanPro.ru

## Что это

Адаптация исходного опросника «СтройПлощадка» под дизайн JanPro.ru на том же движке, что и «Пайплайн разработки»: статическая страница на GitHub Pages + Supabase (PostgreSQL, RPC, Storage, GitHub OAuth для команды).

- Публичная страница: **`/opros.html`**
- Страница ответов для команды: **`/opros-admin.html`** (вход через GitHub, логины из `public.allowed_users`: `batyushin`, `janpro59`)

## Файлы

| Файл | Что |
|---|---|
| `opros.html` | страница опросника (корень сайта, чтобы работали общие компоненты `site/loader.js`) |
| `opros/app.js` | вся логика: 40 вопросов, ветвление, проверки, сверка, реквизиты, сводка, «Не знаю», файлы |
| `opros/styles.css` | стили под JanPro (чёрный/красный, карточки, Roboto) |
| `opros-admin.html` | страница просмотра заявок |
| `opros/admin.js`, `opros/admin.css` | логика и стили страницы заявок |
| `opros/schema.sql` | SQL: таблица `opros_responses`, RLS-политики, RPC `opros_submit`, bucket `opros-files` |

Также в репозитории изменены: `index.html` (кнопка «Опросник для проекта» в финальном CTA) и `components/services.html` (карточка «Опросник для проекта щита»).

## Как устроено хранение

- `public.opros_responses` — по строке на заявку: `answers jsonb`, `view jsonb`, `summary text`, `contact jsonb`, `files jsonb`, `status`, `created_at`.
- Публичная отправка — только через `rpc('opros_submit', {payload})` (security definer). Прямой SELECT для `anon` запрещён.
- Чтение/изменение статуса — только для `authenticated`, у которых GitHub-логин есть в `public.allowed_users` (та же таблица, что у пайплайна; функция `current_github_login()`).
- Файлы — приватный bucket `opros-files` (20 МБ на файл, до 15 файлов из клиента). Аноним может загрузить объект, но не перечислить/прочитать bucket; команда получает signed URL на 1 час.
- Черновик — localStorage `janpro-opros-v1`: ответы, стек, контакты, метаданные загруженных файлов, `response_id`.

## Логика

Портирована из исходника без изменений по смыслу: 40 вопросов, `when(a)`, `path(a)`, `cleanup()`, 11 вопросов с «Не знаю», `num`-ввод, `req` (УЗДП/УЗИП), `files`, `summary()` для инженера, `dkMessages()` — готовые запросы в УК/энергосбыт/сантехнику/мастеру сауны, `viewRows()`.

Отличия от исходного PHP-сайта:

- нет личного кабинета/ссылок `/list/#...` и FIX-режима исправления заявки — вместо них страница `/opros-admin.html` для команды;
- загрузка файлов идёт напрямую в Supabase Storage (без чанков и без 200-МБ лимита); до 20 МБ на файл, картинки >1,2 МБ ужимаются до 2000 px;
- вместо игрового слоя (звук, пиксельный инспектор, «печати», анимации) — спокойный интерфейс в стиле JanPro; все смысловые `h`, `how`, `dknote` сохранены.

## Применение схемы

```sql
-- Supabase SQL Editor: выполнить opros/schema.sql
```

Проверить после применения:

```sql
select id from public.opros_responses limit 1;
select public.opros_submit('{"answers":{},"summary":"test","contact":{},"view":[],"files":[]}'::jsonb);
```

(вторая строка создаст тестовую заявку — потом удалить).

## Как открыть админку

1. Открыть `https://janpro.ru/opros-admin.html`.
2. «Войти через GitHub» — тот же OAuth-провайдер Supabase, что у пайплайна; после входа доступ определяет `allowed_users`.
3. В списке заявок: карточки со статусом (новый/в работе/готово/спам), контакты, полная сводка, таблица «ответы по пунктам», файлы (скачивание по signed URL), экспорт JSON/TXT.

Если redirect после GitHub не сработал: войдите на `https://janpro.ru/pipeline/` (там OAuth уже настроен), затем вернитесь на `/opros-admin.html` — сессия Supabase общая на весь домен.


## PDF → MAX (добавлено 25.12.2026, заменил WhatsApp)

После успешной отправки заявки страница сама вызывает `POST https://137.22.150.46.sslip.io/hooks/opros` с `{response_id}`. Сервер (`twenty-bridge` / `opros_pdf.py`):

1. читает заявку через RPC `opros_get(p_response_id)`;
2. собирает PDF (A4, шрифт DejaVu Sans, шапка JanPro; контакты, таблица всех ответов, «На что обратить внимание», «Запросить паспорта», список файлов);
3. отправляет документ в MAX на рабочий номер **+7 982 469-94-34** через уже работающий MAX-мост (`twenty-max`): файл загружается по `FILE_UPLOAD` (opcode 87), затем уходит в чат «Избранное» собственного аккаунта `chat_id=0` (для MAX id чата = `myId XOR peerId`, для себя = 0);
4. ставит `opros_responses.pdf_sent_at` (или `pdf_error`). Повторный вызов не отправляет дубль, если `pdf_sent_at` уже стоит.

На экране «Принято» показывается статус: «PDF-отчёт отправлен в MAX…»; при ошибке — кнопка «Отправить PDF ещё раз». В админке видно `PDF отправлен` и есть кнопка ручной отправки. Для повторной отправки после сбоя: `opros_mark_pdf(..., p_ok => false)` очищает только отметку успеха, `pdf_error` остаётся для диагностики.

Серверный генератор лежит в `opros/server/opros_pdf.py` (копия на сервере — `/opt/twenty-bridge/opros_pdf.py`), эндпоинт — `/hooks/opros` в `/opt/twenty-bridge/app.py`; отправка медиа в MAX добавлена в `/opt/twenty-max/listener.py` (opcode 87 + multipart upload). Для работы сервера установлен `reportlab` в `/opt/twenty-bridge/venv`, файлы шрифтов DejaVu — исходные системные. Доступ к серверу и WhatsApp-мосту настраивать не нужно: они уже были подключены для CRM/пайплайна.
