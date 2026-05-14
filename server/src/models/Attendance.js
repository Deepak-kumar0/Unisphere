import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      default: null
    },
    teacherName: { type: String, required: true },
    className: { type: String, required: true, trim: true },
    sessionDate: { type: Date, required: true },
    sessionTime: { type: String, required: true },
    status: {
      type: String,
      enum: ["Present", "Absent"],
      required: true
    }
  },
  { timestamps: true }
);

export const Attendance = mongoose.model("Attendance", attendanceSchema);
