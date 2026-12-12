# Backend testing

## Create the test database

Connect to PostgreSQL with an account that can create databases, then run:

```sql
CREATE DATABASE crbs_test TEMPLATE crbs;
```

The test suite connects only to `crbs_test`. Never point its test configuration at `crbs`.

## Configure test environment

Copy `.env.test.example` to `.env.test` in this directory and set the local PostgreSQL password and a private JWT secret. The example database URL targets `crbs_test`. Do not commit `.env.test`.

## Run tests

From `backend`, run:

```sh
npm test
```

The command runs Jest in-band and the integration tests use Supertest.

## Roles and reports

The supported user roles are `Admin`, `User`, and `Staff`. Reports are restricted to `Admin`.

Resource utilization is an estimate based on a default of 12 bookable hours per day per resource. Pass `hours_per_day` to use another assumption; it does not reflect configured availability schedules.
