CAMPUS RESOURCE BOOKING SYSTEM (CRBS)
Project Document

1. PROBLEM STATEMENT
Students and staff struggle to know which university resources are available and how to reserve them. CRBS lets users view, request, approve and manage bookings for university resources in one place.

2. BOOKABLE RESOURCES
- Computer labs
- Lecture halls
- Seminar rooms
- Projectors
- School vehicles
- Sports facilities
- Innovation hub equipment

3. USERS AND PERMISSIONS
Student
- Register / login
- View resources and availability
- Request bookings
- View booking status and history
- Cancel own bookings

Lecturer / Staff
- Everything a student can do
- Book resources (priority handling optional)
- View schedules
- Manage personal reservations

Administrator
- Add / edit / delete resources
- Approve or reject requests (with reason)
- View all bookings
- Generate reports and view utilization

4. KEY FEATURES
Authentication
- Registration, login, logout
- Password reset via email
- Role-based access control (student, staff, admin)

Resource Management
- Add / edit / delete resources
- Upload photos
- Set availability (days, hours) and status (available, maintenance)

Booking Management
- Create booking request
- Conflict checking (no double booking of the same resource and time)
- Approve / reject (with reason)
- Cancel booking
- Booking history

Notifications
- Email alerts: booking received, approved, rejected, cancelled
- In-app notifications

Reports
- Most used resources
- Booking statistics (per day / week / month, by status)
- Resource utilization

5. TECH STACK
Frontend: React.js, Tailwind CSS
Backend: Node.js, Express.js
Database: PostgreSQL (team decision: one database only)
Auth and security: JWT, bcrypt
Other libraries: Multer (uploads), Nodemailer (email)
Testing: Jest, Supertest, Postman
Tools: GitHub, Figma, draw.io / Mermaid, Docker (optional)

6. DATABASE TABLES
users: user_id (PK), name, email (unique), password_hash, role, created_at
resources: resource_id (PK), name, type, location, description, capacity, photo_url, status, created_at
bookings: booking_id (PK), user_id (FK), resource_id (FK), date, start_time, end_time, purpose, status (pending / approved / rejected / cancelled), admin_note, created_at
notifications: notification_id (PK), user_id (FK), message, is_read, date_sent
password_resets: reset_id (PK), user_id (FK), token_hash, expires_at

7. REPOSITORY
GitHub organization: MnuCs
Repository: campus-resource-booking-system (public)

campus-resource-booking-system/
├── .github/            PR template
├── frontend/           React app
├── backend/            Express API
├── database/           Schema and seed scripts
├── docs/               User manual and technical docs
│   └── design/         System analysis and design (UML, ERD, DFD, API spec)
├── tests/              Test suites
├── .gitignore
├── CONTRIBUTING.md
└── README.md

8. TEAM DIVISION (10-15 students)
Team Lead (1): repo owner, reviews and merges PRs, coordinates teams
Team 1 - Frontend (3-4): UI design (Figma), React pages, architecture diagram input
Team 2 - Backend (3-4): APIs, authentication, email, class diagram, API specification
Team 3 - Database (2): schema, SQL, seed data, ERD
Team 4 - Testing (2): unit and integration tests, bug reports, reviews diagrams against requirements
Team 5 - Documentation (2+): user manual, technical docs, requirements, use cases, sequence, activity, state and data flow diagrams

9. GITHUB WORKFLOW
Branches
- main: stable, final code only
- develop: integration branch (default branch)
- feature/<team>-<task>: one branch per task, e.g. feature/backend-auth-api

Rules
- Nobody pushes directly to main or develop (enforced by a repository ruleset).
- All work goes through Pull Requests into develop.
- Each PR needs at least 1 approval before merging.
- Link the issue in the PR (e.g. "Closes #2").
- Commit messages are short and clear, starting with feat:, fix:, docs:, test: or chore:
- Never commit passwords, API keys or .env files. The repository is public.
- The team lead merges develop into main at the end of each milestone.

Each student:
1. Picks an issue and assigns themselves
2. Pulls the latest develop
3. Creates a branch from develop
4. Implements the task and commits
5. Pushes the branch
6. Opens a Pull Request into develop
7. Gets a code review and fixes feedback
8. Merges into develop

Issues and labels
- Labels: frontend, backend, database, testing, docs, design, bug, enhancement
- Issues are tracked on the project board: Backlog, In progress, In review, Done

10. JOINING THE TEAM
1. Create a GitHub account.
2. Fill in the registration form (name, GitHub username, email, preferred teams).
3. Accept the invitation to the MnuCs organization (email or github.com/notifications) within 7 days.
4. Read CONTRIBUTING.md and pick an issue for your team.

11. EXTRA-MARKS FEATURES
- QR code check-in for bookings
- Mobile-friendly interface
- Calendar view
- AI recommendation of available rooms
- SMS notifications
- Resource maintenance tracking

12. SYSTEM ANALYSIS AND DESIGN DELIVERABLES
- Requirements analysis (functional and non-functional)
- Use case diagram and descriptions
- Class diagram
- Entity Relationship Diagram
- Sequence diagrams (login, booking, approval, password reset)
- Activity diagrams (booking process, registration and login)
- State diagram (booking status)
- Architecture and deployment diagram
- Data flow diagrams (level 0 and 1)
- API specification
All stored in docs/design/. Each has a GitHub issue labelled "design". Diagrams must match the database schema and the API.

13. SKILLS DEMONSTRATED
Software engineering, system analysis and design (UML), database design, web development, object-oriented programming, testing, Git/GitHub collaboration.

14. SUGGESTED ORDER OF WORK
1. Requirements, use cases and ERD (Documentation, Database)
2. Database schema and API specification (Database, Backend)
3. Figma designs (Frontend)
4. Authentication, then resources, then bookings (Backend, Frontend)
5. Notifications and reports
6. Testing, bug fixes and documentation throughout
7. Final review, merge develop into main, demo