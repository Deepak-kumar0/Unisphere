# University Management System (MERN)

A starter MERN stack project for managing students, faculty, courses, enrollments, attendance, and admin insights.

## Stack

- MongoDB with Mongoose
- Express.js API
- React + Vite frontend
- Node.js backend

## Project structure

```text
uni-management-system/
|-- client/
|-- server/
|-- package.json
```

## Core features in this starter

- JWT-based authentication with role support
- Admin dashboard overview cards
- Student, faculty, and course management API
- Enrollment and attendance records
- Clean folder structure for scaling

## Setup

1. Install dependencies:

```bash
npm install --workspaces
```

2. Create `server/.env` from `server/.env.example`

3. Start the backend:

```bash
npm run dev:server
```

4. Start the frontend:

```bash
npm run dev:client
```

## Suggested next upgrades

- Add role-based protected frontend routes
- Add charts for analytics
- Add marks, fees, and timetable modules
- Add file uploads for student documents
- Add notifications and announcements
