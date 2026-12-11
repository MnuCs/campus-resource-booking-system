# Naveed's Contribution --- Campus Resources Booking System

**Date:** 11 December 2026\
**Repository:** `MnuCs/campus-resource-booking-system`\
**Branch:** `feature/naveed-crbs`\
**Commit:** `cd67627` --- `Connect login and resource browsing to API`

## 1. Contribution overview

This contribution connects the existing React frontend to the existing
Express/PostgreSQL backend for two areas:

-   User login using the backend authentication API.
-   Viewing resources loaded from the backend instead of hard-coded mock
    data.

The work preserves the existing application structure and UI. It does
not attempt to implement the entire system.

## 2. Changes made

### 2.1 Backend authentication --- `backend/src/controllers/authController.js`

-   Corrected the role value included in the JWT payload to use
    `user.user_role` from the database.
-   This keeps the JWT role claim consistent with the role returned by
    the login API and used by authorization middleware.

### 2.2 Shared frontend store and API helper --- `mnuc-campus-booking/src/store.jsx`

-   Added an API base URL using `VITE_API_URL`, with a local development
    fallback.
-   Added a reusable `apiRequest()` helper for sending requests to the
    backend.
-   The helper attaches a bearer token when one is supplied, sets JSON
    headers when appropriate, handles empty responses, and reports API
    errors.
-   Added token state and exposed token-setting functionality through
    the existing store.
-   Updated logout handling to clear the token as well as the user
    session state.

### 2.3 Login integration --- `mnuc-campus-booking/src/pages/Auth.jsx`

-   Connected the existing login form to `POST /auth/login`.
-   Sends the entered username and password to the backend.
-   Stores the returned JWT and authenticated user details in the
    frontend store.
-   Normalizes the returned role for the frontend.
-   Added request-in-progress and error handling so the user receives
    feedback if login fails.

Other authentication screens, such as registration and password-reset
flows, remain outside this contribution and have not been connected to
the backend.

### 2.4 Resource browsing --- `mnuc-campus-booking/src/pages/Resources.jsx`

-   Replaced the page's mock resource list with data loaded from the
    protected `GET /resources` endpoint.
-   Sends the user's JWT with the request.
-   Maps backend resource fields into the format already used by the
    existing resource cards.
-   Preserved the existing resource display, search, filters, and
    detail/navigation experience.
-   Resource Add, Update, and Delete operations were not connected in
    this contribution. Resource management remains future work for the
    team.

The local database may show an empty resource list until an
administrator adds real resource records. No sample resources were
inserted as part of this work.

## 3. Configuration and local testing

Local development configuration used:

-   Backend API: `http://127.0.0.1:5000/api`
-   Frontend API setting: `VITE_API_URL=http://127.0.0.1:5000/api`
-   Local PostgreSQL database: `crbs_db`

The local `.env` files contain machine-specific configuration and
secrets. They are intentionally excluded from Git and are not part of
this contribution.

Checks completed:

-   Connected successfully to PostgreSQL using the application's
    database role.
-   Started the backend successfully.
-   Confirmed the protected resources endpoint rejects requests without
    authentication.
-   Registered a local test account and successfully authenticated
    through the backend.
-   Successfully logged in through the React frontend.
-   Loaded the Resources page through the authenticated frontend. The
    empty state was expected because no resource records had yet been
    added to the local database.
-   Ran `npm run build` in `mnuc-campus-booking`; Vite completed
    successfully and transformed 45 modules.
-   Ran `git diff --check` / `git diff --cached --check` with no
    reported whitespace errors.

## 4. Files changed

The contribution changed these four files:

1.  `backend/src/controllers/authController.js`
2.  `mnuc-campus-booking/src/pages/Auth.jsx`
3.  `mnuc-campus-booking/src/pages/Resources.jsx`
4.  `mnuc-campus-booking/src/store.jsx`

## 5. Git and handoff

-   **Feature branch:** `feature/naveed-crbs`
-   **Commit:** `cd67627`
-   **Commit message:** `Connect login and resource browsing to API`
-   **Remote:** `origin/feature/naveed-crbs`

The feature branch was pushed successfully to GitHub and is tracking
`origin/feature/naveed-crbs`. The working tree was clean after the push.

.

## 6. Possible follow-up work

The following items were not included in this contribution and should be
discussed with the team before implementation:

-   Connect resource creation, editing, and deletion to the backend.
-   Review and resolve existing resource type naming differences between
    the database schema and backend controller.
-   Integrate the remaining authentication flows with the backend if
    assigned.
-   Integrate bookings and other modules only if they are within the
    agreed contribution scope.


