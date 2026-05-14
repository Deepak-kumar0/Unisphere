import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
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
    dueDate: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Assigned", "Submitted", "Reviewed"],
      default: "Assigned"
    }
  },
  { timestamps: true }
);

export const Task = mongoose.model("Task", taskSchema);
