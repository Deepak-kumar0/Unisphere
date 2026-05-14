export const landingStats = [
  { label: "Role-based Dashboards", value: "3" },
  { label: "Core Modules", value: "6" },
  { label: "One Campus Flow", value: "24/7" }
];

export const landingHighlights = [
  {
    kicker: "Smart Access",
    title: "Separate spaces for admin, teacher, and student",
    description: "Each role gets focused tools without clutter."
  },
  {
    kicker: "Daily Workflow",
    title: "Attendance, results, tasks, and timetable in one place",
    description: "Built for quick academic updates and easy student tracking."
  }
];

export const loginAccounts = [
  {
    role: "super_admin",
    label: "Super Admin",
    name: "Dr. Neha Kapoor",
    email: "nehakapoor.admin@gmail.com",
    password: "admin123"
  }
];

export const seedTeachers = [];
export const seedStudents = [];
export const seedAttendanceRecords = [];
export const seedTasks = [];
export const seedResults = [];
export const seedQueries = [];
export const seedTimetables = [];
export const seedNotices = [
  {
    id: "N-1",
    title: "Mid Term Revision Window",
    message: "Semester 6 students should complete DBMS and Operating Systems revision before Friday.",
    audience: "students",
    course: "B.Tech CSE",
    section: "A",
    semester: 6,
    createdByRole: "teacher",
    createdByName: "Prof. Arjun Mehta",
    createdAt: "2026-04-20T09:00:00.000Z"
  },
  {
    id: "N-2",
    title: "Academic Review Meeting",
    message: "Teachers should update attendance and results before the weekly review meeting.",
    audience: "teachers",
    course: "",
    section: "",
    semester: 0,
    createdByRole: "super_admin",
    createdByName: "Dr. Neha Kapoor",
    createdAt: "2026-04-21T11:30:00.000Z"
  }
];
