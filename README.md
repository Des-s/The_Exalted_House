# The Exalted House — Church Digital Platform

The church website plus a member portal and a staff area for running it: photo albums, Daily Word, sermons, events, ministries, prayer requests, announcements and online giving (tithes and offerings through Paystack).

| Part | Technology | Folder |
|---|---|---|
| Website and portals | Next.js 14, TypeScript, Tailwind CSS | `frontend/` |
| API | Java 25 (LTS), Spring Boot 3, Spring Security (JWT), JPA, Flyway | `backend/` |
| Database | PostgreSQL 16 | Docker volume `pgdata` |
| Files | Cloudinary, or the `uploads` Docker volume if Cloudinary isn't set | |

---

## Quick start (Docker)

You need Docker Desktop (or Docker Engine with the Compose plugin).

```bash
cp .env.example .env        # then open .env and fill it in
docker compose up -d --build
```

- Website: http://localhost:3000
- API: http://localhost:8080/api

The first start takes a few minutes while the images build. Flyway creates the database tables automatically. To follow the logs, run `docker compose logs -f backend`. To stop everything, run `docker compose down`. Your data stays in the Docker volumes. `docker compose down -v` deletes it.

**Sign in as admin:** before the first start, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 8 characters) in `.env`. On startup the backend creates that account. If an account with that email already exists, the backend gives it the Admin role. Sign in at `/login` and the **Manage** area appears.

> **Rebuild after changing addresses.** `SITE_URL` and `API_PUBLIC_URL` are compiled into the website's browser code. After changing either one, run `docker compose up -d --build frontend`. Other settings only need `docker compose up -d`.

> **"Ports are not available" error.** Something on your computer already uses that port, often a local PostgreSQL install on 5432. In `.env`, change `DB_PORT` (e.g. to `55432`), `BACKEND_PORT` or `FRONTEND_PORT`, then run `docker compose up -d` again.

---

## Settings

All settings are in `.env`. `.env.example` lists every one of them with a comment.

| Setting | Needed for | If left blank |
|---|---|---|
| `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Database | Defaults to `exalted_house` / `exalted` / `exalted`. Fine on your own computer, **not for production** |
| `JWT_SECRET` | Signing login tokens | A fixed development secret is used. **Must be set in production** (32+ random characters, e.g. `openssl rand -base64 48`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin account | No admin is created |
| `SITE_URL` | Links in emails and the page Paystack returns people to | `http://localhost:3000` |
| `API_PUBLIC_URL` | The browser's API address and links to uploaded files | `http://localhost:8080` |
| `CORS_ALLOWED_ORIGINS` | Which sites may call the API | `http://localhost:3000`. Set it to the same value as `SITE_URL` |
| `FORWARD_HEADERS_STRATEGY` | Running behind an HTTPS reverse proxy | `none`. Use `framework` behind a proxy |
| `APP_TIMEZONE` | When scheduled Daily Words go live | `Africa/Accra` |
| `PAYSTACK_SECRET_KEY` | Online giving | The giving page can't take payments |
| `CLOUDINARY_URL` | Photo, image and file storage | Files are saved in the `uploads` volume and served by the backend |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM` | Receipts, password resets, notifications | No emails are sent (they are only logged) |
| `FRONTEND_PORT`, `BACKEND_PORT`, `DB_PORT` | Ports on your computer | 3000 / 8080 / 5432 |

### Paystack webhook (required for giving)

When someone gives, Paystack tells the backend that the payment went through. A "success" message in the browser is never trusted on its own. In the Paystack dashboard (**Settings → API Keys & Webhooks**), set the webhook URL to:

```
<API_PUBLIC_URL>/api/giving/webhook        e.g. https://api.theexaltedhouse.org/api/giving/webhook
```

Without this, gifts stay **Pending** and never show as confirmed. Paystack must be able to reach that address from the internet, so it won't work on `localhost` without a tunnel such as ngrok. Use `sk_test_…` keys while testing and switch to `sk_live_…` for launch.

---

## Roles

Everyone who registers is a **Member**. In **Manage → Users**, an admin can give people extra roles, and a person can hold several roles at once.

| Role | Can do |
|---|---|
| Visitor (not signed in) | Read the public site, sermons, public photos, Daily Word and events. Send prayer requests and contact messages. Give as a guest |
| **Member** | All of the above, plus: favorite and download photos, save Daily Words, register for events, see their own prayer requests, giving history and receipts |
| **Media** | Create and edit albums, upload photos, manage captions and categories |
| **Pastor** | Write, schedule and archive the Daily Word. Review and update prayer requests |
| **Admin** | Everything: users and roles, sermons, events, ministries, announcements, giving reports, contact messages, audit log |

The rules are enforced in the backend. Hiding a button in the website is only a convenience.

---

## Church details to fill in before launch

`frontend/lib/church.ts` contains placeholder values for the address, phone, email, service times, social links, map, story and leadership. Replace them with the real details, then rebuild the frontend.

---

## Developing without Docker

You need Java 25, Node.js 20 and a PostgreSQL 16 database.

**Database:** create a database and user that match `backend/src/main/resources/application.yml`, or start only the database with `docker compose up -d db`.

**Backend** (http://localhost:8080):

```bash
cd backend
mvn spring-boot:run           # needs Maven 3.9+
mvn package -DskipTests        # build the jar into target/
```

The backend reads the same setting names as `.env` from environment variables, for example `DB_URL`, `JWT_SECRET` and `ADMIN_EMAIL`. See `application.yml` for each one's default.

**Frontend** (http://localhost:3000):

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev                   # development server
npm run build && npm start    # production build
```

> On Windows, keep the project in a folder whose path has no `!` in it. Next.js's build tools fail on such paths.

---

## Going live checklist

1. Real church details in `frontend/lib/church.ts`.
2. In `.env`: a strong `DB_PASSWORD`, a strong `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
3. Your real addresses (e.g. `https://www.theexaltedhouse.org` and `https://api.theexaltedhouse.org`) in `SITE_URL`, `API_PUBLIC_URL` and `CORS_ALLOWED_ORIGINS`.
4. HTTPS in front of both, from a reverse proxy (Caddy, Nginx, Traefik) or your host. When you use a proxy, set `FORWARD_HEADERS_STRATEGY=framework`.
5. Paystack live key, plus the webhook URL set in the Paystack dashboard.
6. `CLOUDINARY_URL`. If you use the `uploads` volume instead, back it up.
7. SMTP settings, then send yourself a password reset to check that email works.
8. Regular database backups, e.g. `docker compose exec db pg_dump -U exalted exalted_house > backup.sql`.

## Project layout

```
frontend/   Next.js app: app/ (pages), components/, lib/ (API client, church details)
backend/    Spring Boot app: src/main/java/com/exaltedhouse/<feature>/, db/migration/ (Flyway SQL)
docker-compose.yml, .env.example
```
