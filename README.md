@'
# Campus Resource Booking System (CRBS)

A web system that lets students and staff view, request and manage bookings for university resources such as computer labs, lecture halls, seminar rooms, projectors, school vehicles, sports facilities and innovation hub equipment.

## Features
- Registration, login, password reset, role-based access (student, staff, admin)
- Resource management (add, edit, delete, photos, availability)
- Booking requests with conflict checking, approval or rejection, cancellation, history
- Email and in-app notifications
- Reports: most used resources, booking statistics, utilization

## Tech Stack
- Frontend: React.js, Tailwind CSS
- Backend: Node.js, Express.js
- Database: PostgreSQL
- Tools: GitHub, Postman, Figma, draw.io, Docker (optional)

## Repository Structure
- frontend/        React app
- backend/         Express API
- database/        Schema and seed scripts
- docs/            User manual and technical docs
- docs/design/     System analysis and design (UML, ERD, DFD, API spec)
- tests/           Test suites

## Teams
Frontend, Backend, Database, Testing, Documentation. Design work is shared (see docs/design/README.md).

## Getting Started
See CONTRIBUTING.md for the full workflow. In short:
1. Clone the repo and run: git checkout develop
2. Pick an issue and assign yourself
3. Create a branch: git checkout -b feature/your-task
4. Commit, push, and open a Pull Request into develop

## Rules
No direct pushes to main or develop. All changes go through Pull Requests with at least 1 review.

## Team Lead
MnuCs organization, repo owner.
'@ | Set-Content README.md