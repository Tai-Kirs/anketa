# Анкета — создание анкет, прохождение опросов и аналитика

Учебный full-stack веб-сервис: пользователь создаёт анкеты с вопросами, вариантами ответов, обязательностью и баллами, проходит их, а затем смотрит результаты в виде KPI, линейного графика и стековых диаграмм, сводной таблицы и экспортирует данные в Excel (CSV).

## Стек

| Слой | Технологии |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, React Hook Form, Recharts, Axios, Tailwind CSS 4 (точечно: `Filter`, `EmployerCard`, страница списка анкет) |
| Стили | Дизайн-система CMS-темы (`Golos Text VF`, `Tilda Sans VF`) + Tailwind-утилиты без preflight для пересобранных элементов |
| Backend | ASP.NET Core 10, Entity Framework Core 10, JWT (access + refresh), BCrypt |
| БД | PostgreSQL 15 |
| Раздача frontend | Nginx (gzip, кэширование ассетов, SPA fallback) |
| Тесты и замеры | NUnit 4 + NUnitLite, BenchmarkDotNet 0.14, Lighthouse |
| Оркестрация | Docker Compose v2 |

## Возможности

- Регистрация, вход, выход, обновление профиля.
- Личный кабинет: сотрудники (добавление/удаление), список своих анкет.
- Список своих анкет: поиск, сортировка (`Новые`, `Старые`, `По алфавиту`, `По статусу`), меню карточки.
- Конструктор анкеты: один/несколько вариантов ответа, обязательный вопрос, режим баллов, добавление и удаление вопросов и вариантов, сохранение в черновик или публикация.
- Прохождение опубликованной анкеты с проверкой обязательных вопросов и подсчётом баллов.
- Доступ только для авторизованных пользователей: гость на любом разделе видит пустую страницу с предложением войти или зарегистрироваться; данные анкет при этом не загружаются.
- Результаты: KPI, линейный график динамики, стековые диаграммы по вопросам с процентами и средними баллами, фильтр по диапазону дат (пресеты и произвольные даты), вкладка «Сводка и баллы», экспорт CSV (`UTF-8 BOM`, `;`).
- Смена статуса анкеты, удаление анкет и сотрудников.
- SEO: мета-теги и Open Graph, JSON-LD, динамические title/description/canonical, `robots.txt`, `sitemap.xml`.

## Структура репозитория

```text
.
├── AnketFrontend/              # React + Vite
│   ├── public/                 # favicon, robots.txt, sitemap.xml
│   ├── src/
│   │   ├── components/         # Header, Filter, AnketCard, EmployerCard, модалки, графики
│   │   ├── pages/              # список, конструктор, результаты, прохождение, кабинет
│   │   ├── styles/             # тема CMS, стили графиков, точечные доработки
│   │   └── utils/              # аналитика, SEO
│   └── nginx.conf              # gzip, cache-control, security-заголовки
├── AnketBackend/
│   ├── AnketApi/               # ASP.NET Core Web API, сервисы, DTO
│   ├── DbAnket/                # EF Core: сущности, контекст, миграции
│   ├── Tests/                  # unit-тесты сервисов и сидера (NUnit), 55 тестов
│   └── Benchmarks/             # BenchmarkDotNet: legacy-запросы и оптимизированные
├── docs/performance/           # отчёты бенчмарков и Lighthouse, методика замеров
├── cms/                        # учебная CMS-версия (WordPress + MariaDB), не обязательна
├── docker-compose.yaml         # db + backend + frontend
└── README.md
```

## Запуск с нуля на другой машине

### 1. Что установить

- **Git** — для клонирования репозитория.
- **Docker Desktop** (Windows/macOS) или **Docker Engine + плагин Compose** (Linux).
- Для локальной разработки вне Docker дополнительно: **.NET SDK 10** и **Node.js 22+ / npm** (проверено на Node 24.21).

Проверка:

```bash
git --version
docker --version
docker compose version
```

### 2. Получить проект

```bash
git clone https://github.com/Tai-Kirs/anketa.git anket
cd anket
```

Если проект передан архивом — распакуйте архив и откройте терминал в папке с `docker-compose.yaml`.

### 3. Запустить весь стек

```bash
docker compose up -d --build
```

Что произойдёт автоматически:

1. Поднимется PostgreSQL 15 с базой `anketdb`, пользователем `appuser` и паролем `apppassword` (порт `5432`).
2. Соберётся и запустится ASP.NET Core API на порту `5000`; при старте EF Core создаст таблицы (`EnsureCreated`).
3. Соберётся React-приложение и раздастся через Nginx на порту `3000`.

Проверить состояние:

```bash
docker compose ps
```

Ожидаемо: контейнеры `db`, `backend`, `frontend` в состоянии `Up`/`healthy`.

Первый запуск может занять 1–3 минуты: скачиваются образы и зависимости.

### 4. Открыть и проверить

| Что | Адрес |
| --- | --- |
| Приложение | http://localhost:3000 |
| Health-проверка API | http://localhost:5000/anket/all |
| Swagger UI | http://localhost:5000/swagger |
| OpenAPI JSON | http://localhost:5000/swagger/v1/swagger.json |
| CMS-версия (если запущена отдельно) | http://localhost:8083 |

При первом запуске backend автоматически создаёт демо-данные: руководителя, 2 сотрудников, 5 анкет (4 опубликованные и 1 черновик) и 102 заполнения. Среди них — анкета «Индекс удовлетворённости работой — 2026» из 6 вопросов, один из которых содержит 8 вариантов ответа. Повторный запуск безопасен: существующие демо-данные не дублируются, недостающие добавляются. Пока пользователь не вошёл, все разделы показывают пустые страницы с кнопками **«Войти»** и **«Регистрация»**.

**Демо-доступ основного приложения:**
- Почта: `manager@anketa.local`
- Пароль: `anketa_demo_2026`

Можно также нажать **«Вход» → «Регистрация»** и создать нового пользователя (пароль от 8 символов), затем добавить сотрудника, создать и пройти анкету, посмотреть графики, сводку и экспорт.

### 5. Остановка и полный сброс

```bash
docker compose down       # остановить, данные БД сохраняются в volume postgres_data
docker compose down -v    # остановить и удалить БД (следующий запуск — с чистой базой)
```

Если порты `3000`, `5000` или `5432` заняты, измените их в `docker-compose.yaml` (левая часть `порты: хост:контейнер`).

## Локальная разработка без Docker

Нужны установленные PostgreSQL 15 (или поднятый только контейнер БД) и .NET SDK 10.

```bash
# 1. Только база в Docker
docker compose up -d db

# 2. Backend (из корня; строка подключения по умолчанию — localhost:5432)
dotnet restore AnketBackend/AnketApi/AnketApi.csproj
dotnet run --project AnketBackend/AnketApi/AnketApi.csproj --no-launch-profile --urls http://localhost:5000

# 3. Frontend в отдельном терминале
cd AnketFrontend
npm ci
npm run dev -- --host localhost
```

Frontend откроется на http://localhost:5173; CORS backend разрешает `localhost:5173` и `localhost:3000`.
Для подключения к другой БД задайте переменную окружения:

```bash
ConnectionStrings__DefaultConnection="Host=localhost;Port=5432;Database=anketdb;Username=appuser;Password=apppassword" \
  dotnet run --project AnketBackend/AnketApi/AnketApi.csproj --no-launch-profile --urls http://localhost:5000
```

(В PowerShell используйте `$env:ConnectionStrings__DefaultConnection="..."`.)

Сборка frontend и проверка линтером:

```bash
cd AnketFrontend
npm run lint
npm run build
```

> Если `npm run build` в изолированной среде падает с `spawn EPERM` при загрузке нативного Tailwind-плагина, запустите команду в обычном терминале вне песочницы. В Docker-сборке этой проблемы нет.

## Unit-тесты

Тесты лежат в `AnketBackend/Tests`: `AnketServiceTests` (создание, списки, статусы, удаление, отправка и баллы), `UserServiceTests` (пользователи, сотрудники, удаление), `AuthServiceTests` (вход, refresh, сессии), `JwtServiceTests` и `DemoDataSeederTests`.

```bash
dotnet test AnketBackend/Tests/Tests.csproj
```

В некоторых изолированных средах VSTest не может запустить `testhost` (ошибка доступа к родительскому процессу). В проект добавлен NUnitLite-раннер, который запускает те же тесты без VSTest:

```bash
dotnet run --project AnketBackend/Tests/Tests.csproj -- --noresult
```

Ожидаемый результат: **55 passed, 0 failed**.

### SEO

- `index.html`: `lang="ru"`, title, description, Open Graph, Twitter Card, theme-color, JSON-LD `WebApplication`.
- `src/utils/seo.js` + `useSeo`: индивидуальные title, description, canonical и Open Graph для каждого маршрута; `noindex, nofollow` для личного кабинета и черновиков.
- `public/robots.txt`, `public/sitemap.xml`.
- Перед публикацией замените `https://anketa.example` в `sitemap.xml` и `robots.txt` на реальный домен. Для индексации динамических SPA-маршрутов в production желательно добавить prerender/SSR, но базовые мета-теги и семантика уже настроены.

## REST API

### Swagger / OpenAPI

Интерактивная документация доступна и в Docker, и при локальном запуске backend:

- Swagger UI: http://localhost:5000/swagger
- Спецификация OpenAPI: http://localhost:5000/swagger/v1/swagger.json

В документации описаны 15 эндпоинтов, сгруппированных по тегам «Анкеты», «Прохождение», «Аутентификация», «Сотрудники» и «Личный кабинет»: у каждого есть краткое название, назначение, параметры, схемы запроса/ответа и коды ответов (`200`, `400`, `401`, `404`). Для работы с защищёнными запросами нажмите **Authorize**, получите `access_token` через `POST /auth/login` и вставьте сам токен — Swagger сам добавит префикс `Bearer`. Демо-доступ: `manager@anketa.local` / `anketa_demo_2026`.

### Основные маршруты

| Метод | Маршрут | Назначение |
| --- | --- | --- |
| `POST` | `/users` | регистрация |
| `POST` | `/auth/login`, `/auth/refresh`, `/auth/logout` | аутентификация (JWT) |
| `GET` | `/anket/all`, `/anket/user/{id}` | списки анкет (оптимизированные проекции) |
| `POST` | `/anket` | создание (в теле можно передать `status: "UNPUBLISH"` для черновика) |
| `GET` | `/anket/{id}` | анкета, вопросы, заполнения и баллы |
| `PUT` | `/anket/{id}` | смена статуса (`{ "status": "PUBLISH" \| "UNPUBLISH" }`) |
| `DELETE` | `/anket/{id}` | удаление анкеты |
| `POST` | `/anket/{id}/submit` | отправка ответов и подсчёт баллов |
| `GET` | `/users/account/{id}` | личный кабинет |
| `PUT` | `/users/update/{id}` | обновление профиля |
| `POST` | `/users/employer` | добавление сотрудника |
| `DELETE` | `/users/employer/{id}` | удаление сотрудника |

## Настройки и безопасность

- Строка подключения и JWT-параметры — в `AnketBackend/AnketApi/appsettings.json`; в Docker переменные окружения из `docker-compose.yaml` их переопределяют.
- Пароли хранятся как BCrypt-хеши. Access-token живёт 15 минут, refresh-token — 7 дней. При повторном входе запись сессии переиспользуется (у пользователя одна активная сессия).
- Для production обязательно замените `Jwt:SecretKey` и пароли БД; при необходимости ограничьте доступ к Swagger или отключите его.
- В `cms/` используется отдельный WordPress-стек со своими контейнерами и портом `8083`; он не нужен для работы React-приложения. Запуск CMS описан в [`cms/README.md`](cms/README.md).

## Демо-данные

Демо-данные есть в обеих версиях приложения. Демо-руководитель — Анна Смирнова; под ней видны 5 анкет (4 опубликованные и 1 черновик), 102 заполнения, 2 сотрудника, графики, результаты и личный кабинет. Новая демо-анкета «Индекс удовлетворённости работой — 2026» содержит 6 вопросов, включая вопрос с 8 вариантами ответа.

**Демо-доступ (одинаков для React + .NET и CMS):**

- Почта: `manager@anketa.local`
- Пароль: `anketa_demo_2026`

Сотрудники (для дополнительной проверки):
- `elena@anketa.local` / `anketa_emp_2026`
- `dmitry@anketa.local` / `anketa_emp_2026`

### Основное приложение (React + .NET)

Демо-данные создаёт `DemoDataSeeder` при старте backend, если пользователя `manager@anketa.local` ещё нет. Управление — параметр `SeedDemoData` в `appsettings.json` (по умолчанию `true`); отключить можно переменной окружения `SeedDemoData=false`. Чтобы получить чистую БД с повторным сидингом:

```bash
docker compose down -v
docker compose up -d --build
```

Адрес приложения: http://localhost:3000. Демо-данные также покрыты unit-тестом `DemoDataSeederTests`.

### CMS-версия

CMS-версия повторяет ограничение доступа React-приложения: пока пользователь не вошёл, все разделы показывают пустые страницы с предложением войти или зарегистрироваться, а список анкет после входа содержит только анкеты текущего пользователя. Восстановить демо-данные CMS можно командой из папки `cms`:

```bash
docker compose -f docker-compose.yml run --rm --entrypoint wp wp-init anketa seed --force
```

Адрес CMS: http://localhost:8083. Для входа откройте сайт, нажмите «Вход» и введите почту и пароль руководителя.

Администратор WordPress (`/wp-admin/`): логин `admin`, пароль `anketa_admin_2026`.

## Диагностика

| Проблема | Решение |
| --- | --- |
| `docker compose ps` показывает `Exited` | `docker compose logs backend` / `docker compose logs db` |
| Порт занят | измените порт в `docker-compose.yaml` |
| Нужно начать с чистой БД | `docker compose down -v && docker compose up -d --build` |
| Frontend не видит API | проверьте, что backend на `http://localhost:5000`, а frontend открыт на `localhost:3000` или `localhost:5173` |
| `dotnet test` падает с ошибкой testhost | `dotnet run --project AnketBackend/Tests/Tests.csproj -- --noresult` |
| Нужно пересобрать только frontend | `docker compose up -d --build frontend` |
