import mongoose from "mongoose";

const querySchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },
    studentName: { type: String, required: true },
    category: { type: String, required: true },
    message: { type: String, required: true },
    targetRole: {
      type: String,
      enum: ["admin", "teacher"],
      default: "admin"
    },
    targetTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      default: null
    },
    targetTeacherName: { type: String, default: "" },
    reply: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Open", "Resolved"],
      default: "Open"
    },
    resolvedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

export const Query = mongoose.model("Query", querySchema);
