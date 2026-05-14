import express from "express";
import {
  bootstrapDemoData,
  createSuperAdmin,
  getCurrentUser,
  loginUser,
  registerUser
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { requestStudentRegistration as requestStudentRegistrationFromRole } from "../controllers/roleController.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/admin-signup", createSuperAdmin);
router.post("/login", loginUser);
router.post("/bootstrap-demo", bootstrapDemoData);
router.post("/student-signup-request", requestStudentRegistrationFromRole);
router.get("/me", protect, getCurrentUser);

export default router;
