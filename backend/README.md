# Local setup

## 1. Set up the database

Install PostgreSQL and make sure its service is running. Open **SQL Shell (psql)**, log in as `postgres`, and run:

```text
CREATE DATABASE crbs;
\c crbs
\i 'C:/path/to/repo/database/users.sql'
\i 'C:/path/to/repo/database/resources.sql'
\i 'C:/path/to/repo/database/bookings.sql'
\i 'C:/path/to/repo/database/notifications.sql'
\i 'C:/path/to/repo/database/password_resets.sql'
\dt
```

Replace `C:/path/to/repo` with the repository's actual path. The final command should show five tables.

If `psql` is on your PATH, you can instead run these commands from the repository root. Create the database first:

```sh
psql -U postgres -c "CREATE DATABASE crbs;"
psql -U postgres -d crbs -f database/users.sql
psql -U postgres -d crbs -f database/resources.sql
psql -U postgres -d crbs -f database/bookings.sql
psql -U postgres -d crbs -f database/notifications.sql
psql -U postgres -d crbs -f database/password_resets.sql
```

## 2. Configure the backend

From the repository root, copy the example settings:

```powershell
Copy-Item backend\.env.example backend\.env
```

Edit `backend/.env`:

- Set `DATABASE_URL` to your PostgreSQL password. URL-encode special characters: `#` as `%23`, `@` as `%40`, `/` as `%2F`, and `:` as `%3A`.
- Set `JWT_SECRET` to at least 32 characters. Generate one with:

  ```sh
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```

- Keep `CLIENT_URL` exactly `http://localhost:5173` (no trailing slash).
- The `EMAIL_*` values can stay as shown. The app works without configured email, but forgot-password email sending will log `Email failed` in the terminal.

## 3. Start the backend

From the repository root:

```sh
cd backend
npm install
npm run dev
```

Expect: `Your backend server is running on port 5000`. If it exits with `Missing .env values: ...`, add the named values; that check is intentional.

## 4. Create an admin

Resource creation, editing, and deletion are Admin-only. Register in the app with your school email, then run this in `psql`, replacing the email with yours:

```sql
UPDATE users SET user_role = 'Admin' WHERE email = 'your.email@students.mnu.ac.ke';
```

Log in again so your new token has the Admin role.

## 5. Start the frontend

In another terminal, from the repository root:

```powershell
Copy-Item frontend\.env.example frontend\.env
```

Set `VITE_API_URL=http://localhost:5000` in `frontend/.env`, then run:

```sh
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

## 6. Run tests

Tests use a separate database and never connect to `crbs`. Create it from `psql`:

```sql
CREATE DATABASE crbs_test TEMPLATE crbs;
```

Copy `backend/.env.test.example` to `backend/.env.test` and fill in the PostgreSQL password. Do not commit `.env.test`. From `backend`, run:

```sh
npm test
```

The command runs Jest in-band and the integration tests use Supertest. The test suite connects only to `crbs_test`; never point its configuration at `crbs`.

## Existing databases

If your `users` table was created before the `full_name` change, apply the migration from the Database team's PR. To start clean instead, drop `crbs`, recreate it, and rerun the five schema files above.

## Roles and reports

The supported user roles are `Admin`, `User`, and `Staff`. Reports are restricted to `Admin`.

Resource utilization is an estimate based on a default of 12 bookable hours per day per resource. Pass `hours_per_day` to use another assumption; it does not reflect configured availability schedules.
