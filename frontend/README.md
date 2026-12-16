# MNUC Campus Booking Platform (React + Vite)

## Run it
    npm install
    npm run dev        # http://localhost:5173
    npm run build      # production build in dist/

Demo login: any username/password. Username `admin` opens the admin views
(Approvals, Reports, resource add/edit/delete). Any 6 digits pass verification.

## Structure
    src/
      main.jsx            entry (HashRouter + store)
      App.jsx             routes + dashboard
      store.jsx           app state, mock data, mock api()
      theme.css           MNUC brand tokens + all styles
      components/ui.jsx   Pill, Chips, Modal, Skeleton, ErrorState, useLoad
      components/TopBar.jsx  nav + notification bell/dropdown
      pages/Auth.jsx      Login, Register (with confirm password), Verify, Forgot
      pages/Resources.jsx resource list, details, admin form + photo upload
      pages/Bookings.jsx  Book, My Bookings / History, Admin Approvals
      pages/Reports.jsx   admin KPIs + Chart.js charts

## Next steps
- Brand colours: edit the tokens at the top of `src/theme.css`.
- Backend: replace `api()` in `store.jsx` with real fetch calls
  (auth, email verification codes, bookings, resources, notifications).
