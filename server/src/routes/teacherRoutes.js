import express from "express";
import { authorize, protect } from "../middleware/authMiddleware.js";
import {
  assignTask,
  createNotice,
  createTimetable,
  createResult,
  getTeacherDashboard,
  resolveStudentQuery,
  teacherCreateStudent,
  updateStudent,
  updateAttendance
} from "../controllers/roleController.js";

const router = express.Router();

router.use(protect, authorize("teacher"));
router.get("/dashboard", getTeacherDashboard);
router.post("/students", teacherCreateStudent);
router.patch("/students/:id", updateStudent);
router.post("/tasks", assignTask);
router.post("/notices", createNotice);
router.post("/timetable", createTimetable);
router.post("/results", createResult);
router.patch("/attendance/:studentId", updateAttendance);
router.patch("/queries/:queryId/resolve", resolveStudentQuery);

export default router;
