import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    studentId: { type: String, required: true, unique: true },
    department: { type: String, required: true },
    course: { type: String, default: "" },
    section: { type: String, default: "" },
    rollNo: { type: String, default: "" },
    semester: { type: Number, default: 1 },
    phone: { type: String, default: "" },
    attendance: { type: String, default: "Pending" },
    result: { type: String, default: "Pending" }
  },
  { timestamps: true }
);

export const Student = mongoose.model("Student", studentSchema);
