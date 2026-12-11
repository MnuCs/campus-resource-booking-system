# CRBS Frontend

The frontend application for the **Campus Resource Booking System (CRBS)**, built with React, Vite and Tailwind CSS.

## Overview

The frontend provides the user interface through which students, lecturers and administrators interact with the Campus Resource Booking System.

Current implementation includes:

- User login using email or username.
- User registration.
- Forgot-password and reset-password interfaces.
- Authentication context and session restoration.
- Protected application routes.
- Role-aware route protection support.
- Centralized API communication using the Fetch API.
- Reusable authentication form components.

Resource management, booking workflows, dashboards, notifications and reports are planned for subsequent implementation.

## Technology Stack

- React
- Vite
- Tailwind CSS
- React Router
- JavaScript
- Fetch API

## Prerequisites

Install the following before running the frontend:

- Node.js (compatible with the installed Vite version).
- npm.
- A running CRBS backend API.

## Getting Started

### 1. Navigate to the frontend directory

```bash
cd frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a local `.env` file from the example:

**PowerShell:**
```powershell
Copy-Item .env.example .env
```

Configure the API base URL in `.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Adjust the URL if your backend runs on a different host or port.

### 4. Start the development server

```bash
npm run dev
```

Vite will display the local development URL, usually:

```text
http://localhost:5173
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint checks |

## Project Structure

```text
frontend/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   ├── navigation/
│   │   └── ui/
│   ├── context/
│   ├── hooks/
│   ├── layouts/
│   ├── pages/
│   │   ├── admin/
│   │   ├── auth/
│   │   ├── bookings/
│   │   ├── dashboard/
│   │   └── resources/
│   ├── routes/
│   ├── services/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── .env.example
├── index.html
├── package.json
└── vite.config.js
```

## API Integration

The frontend communicates with the backend through the centralized API service in `src/services/api.js`.

The API base URL is configured using `VITE_API_BASE_URL`.

Authentication-related API operations are organized in `src/services/authService.js`.

The backend must be running and accessible for live authentication and other API-dependent functionality.

## Development Guidelines

- Use reusable components where appropriate.
- Keep API communication inside service modules.
- Keep authentication state inside the authentication context.
- Protect routes that require authentication.
- Follow the repository's Git branching and pull-request workflow.
- Never commit `.env`, credentials, tokens or other secrets.
- Run lint and production build checks before submitting changes.
