import express from "express";
import { authorize, protect } from "../middleware/authMiddleware.js";
import {
  askStudentChatbot,
  createStudentQuery,
  getStudentDashboard
} from "../controllers/roleController.js";

const router = express.Router();

router.use(protect, authorize("student"));
router.get("/dashboard", getStudentDashboard);
router.post("/queries", createStudentQuery);
router.post("/chatbot", askStudentChatbot);

export default router;
