import { Attendance } from "../models/Attendance.js";
import { Course } from "../models/Course.js";
import { Enrollment } from "../models/Enrollment.js";
import { Faculty } from "../models/Faculty.js";
import { Student } from "../models/Student.js";

export const getDashboardStats = async (_req, res) => {
  try {
    const [students, faculty, courses, enrollments, attendance] = await Promise.all([
      Student.countDocuments(),
      Faculty.countDocuments(),
      Course.countDocuments(),
      Enrollment.countDocuments(),
      Attendance.countDocuments({ status: "present" })
    ]);

    return res.json({
      students,
      faculty,
      courses,
      enrollments,
      attendanceMarked: attendance
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
