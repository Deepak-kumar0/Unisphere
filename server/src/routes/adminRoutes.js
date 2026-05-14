import express from "express";
import { authorize, protect } from "../middleware/authMiddleware.js";
import {
  approveStudentRegistration,
  createNotice,
  createStudent,
  createTeacher,
  deleteStudent,
  deleteTeacher,
  getSuperAdminDashboard,
  updateTeacher,
  updateStudent
} from "../controllers/roleController.js";

const router = express.Router();

router.use(protect, authorize("super_admin"));
router.get("/dashboard", getSuperAdminDashboard);
router.post("/teachers", createTeacher);
router.patch("/teachers/:id", updateTeacher);
router.delete("/teachers/:id", deleteTeacher);
router.post("/students", createStudent);
router.post("/notices", createNotice);
router.patch("/students/:id", updateStudent);
router.delete("/students/:id", deleteStudent);
router.patch("/student-requests/:requestId/approve", approveStudentRegistration);

export default router;
