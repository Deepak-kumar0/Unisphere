import { Attendance } from "../models/Attendance.js";
import { Faculty } from "../models/Faculty.js";
import { Notice } from "../models/Notice.js";
import { Query } from "../models/Query.js";
import { Result } from "../models/Result.js";
import { Student } from "../models/Student.js";
import { StudentRegistrationRequest } from "../models/StudentRegistrationRequest.js";
import { Task } from "../models/Task.js";
import { Timetable } from "../models/Timetable.js";
import { User } from "../models/User.js";
import {
  serializeAttendance,
  serializeQuery,
  serializeResult,
  serializeStudent,
  serializeTask,
  serializeTeacher,
  serializeTimetable,
  serializeNotice
} from "../utils/serializers.js";

const makeStudentId = (seed = "") =>
  `STU-${Date.now()}${seed ? `-${String(seed).slice(-6)}` : ""}`;
const makeFacultyId = (seed = "") =>
  `FAC-${Date.now()}${seed ? `-${String(seed).slice(-6)}` : ""}`;

const getStudentByUser = async (user) =>
  Student.findOne({ email: user.email });

const getTeacherByUser = async (user) =>
  Faculty.findOne({ email: user.email });

const MIN_ATTENDANCE_PERCENT = 75;

const upsertFacultyForUser = async (user, fallback = {}) => {
  let faculty = null;

  if (user.referenceId) {
    faculty = await Faculty.findById(user.referenceId);
  }

  if (!faculty) {
    faculty = await Faculty.findOne({ email: user.email });
  }

  if (!faculty) {
    faculty = await Faculty.create({
      fullName: fallback.name || user.name,
      email: user.email,
      facultyId: makeFacultyId(user._id),
      department: fallback.department || "General",
      designation: fallback.designation || "Teacher",
      phone: fallback.phone || "",
      qualification: fallback.qualification || ""
    });
  } else {
    faculty.fullName = faculty.fullName || fallback.name || user.name;
    faculty.department = faculty.department || fallback.department || "General";
    faculty.designation = faculty.designation || fallback.designation || "Teacher";
    faculty.phone = faculty.phone || fallback.phone || "";
    faculty.qualification = faculty.qualification || fallback.qualification || "";
    await faculty.save();
  }

  if (!user.referenceId || String(user.referenceId) !== String(faculty._id)) {
    user.referenceId = faculty._id;
    await user.save();
  }

  return faculty;
};

const upsertStudentForUser = async (user, fallback = {}) => {
  let student = null;

  if (user.referenceId) {
    student = await Student.findById(user.referenceId);
  }

  if (!student) {
    student = await Student.findOne({ email: user.email });
  }

  if (!student) {
    student = await Student.create({
      fullName: fallback.name || user.name,
      email: user.email,
      studentId: makeStudentId(user._id),
      department: fallback.department || "General",
      course: fallback.course || fallback.department || "General",
      section: fallback.section || "A",
      rollNo: fallback.rollNo || `RN-${String(user._id).slice(-5)}`,
      semester: Number(fallback.semester) || 1,
      phone: fallback.phone || "",
      attendance: fallback.attendance || "Pending",
      result: fallback.result || "Pending"
    });
  } else {
    student.fullName = student.fullName || fallback.name || user.name;
    student.department = student.department || fallback.department || "General";
    student.course = student.course || fallback.course || fallback.department || "General";
    student.section = student.section || fallback.section || "A";
    student.rollNo = student.rollNo || fallback.rollNo || `RN-${String(user._id).slice(-5)}`;
    student.semester = student.semester || Number(fallback.semester) || 1;
    student.phone = student.phone || fallback.phone || "";
    student.attendance = student.attendance || fallback.attendance || "Pending";
    student.result = student.result || fallback.result || "Pending";
    await student.save();
  }

  if (!user.referenceId || String(user.referenceId) !== String(student._id)) {
    user.referenceId = student._id;
    await user.save();
  }

  return student;
};

export const ensureProfilesFromUsers = async () => {
  const [teacherUsers, studentUsers] = await Promise.all([
    User.find({ role: "teacher" }).sort({ createdAt: -1 }),
    User.find({ role: "student" }).sort({ createdAt: -1 })
  ]);

  for (const user of teacherUsers) {
    await upsertFacultyForUser(user);
  }

  for (const user of studentUsers) {
    await upsertStudentForUser(user);
  }
};

const getWeekdayName = (value) =>
  new Date(value).toLocaleDateString("en-US", { weekday: "long" });

const isTimeWithinRange = (time, start, end) => time >= start && time <= end;

const buildAttendanceSummary = (records) => {
  const totalClasses = records.length;
  const attendedClasses = records.filter((record) => record.status === "Present").length;
  const absentClasses = totalClasses - attendedClasses;
  const percentage = totalClasses === 0 ? 0 : Math.round((attendedClasses / totalClasses) * 100);

  let classesNeededForMinimum = 0;
  if (totalClasses > 0 && percentage < MIN_ATTENDANCE_PERCENT) {
    classesNeededForMinimum = Math.max(
      0,
      Math.ceil(
        (MIN_ATTENDANCE_PERCENT * totalClasses - 100 * attendedClasses) /
          (100 - MIN_ATTENDANCE_PERCENT)
      )
    );
  }

  return {
    totalClasses,
    attendedClasses,
    absentClasses,
    percentage,
    minimumRequired: MIN_ATTENDANCE_PERCENT,
    classesNeededForMinimum
  };
};

const buildSubjectAttendanceInsights = (records) =>
  records.reduce((accumulator, record) => {
    const subject = record.className;
    if (!accumulator[subject]) {
      accumulator[subject] = { subject, present: 0, absent: 0, percentage: 0 };
    }

    if (record.status === "Present") {
      accumulator[subject].present += 1;
    } else {
      accumulator[subject].absent += 1;
    }

    const total = accumulator[subject].present + accumulator[subject].absent;
    accumulator[subject].percentage = total === 0 ? 0 : Math.round((accumulator[subject].present / total) * 100);
    return accumulator;
  }, {});

const buildStudentPerformanceInsights = (student, attendanceRecords, results) => {
  const attendanceBySubject = Object.values(buildSubjectAttendanceInsights(attendanceRecords));
  const resultsBySubject = results.reduce((accumulator, item) => {
    if (!accumulator[item.subject]) {
      accumulator[item.subject] = [];
    }
    accumulator[item.subject].push(item);
    return accumulator;
  }, {});

  const subjectScores = Object.entries(resultsBySubject).map(([subject, items]) => {
    const totalObtained = items.reduce((sum, item) => sum + Number(item.marksObtained || 0), 0);
    const totalMarks = items.reduce((sum, item) => sum + Number(item.totalMarks || 0), 0);
    const percentage = totalMarks > 0 ? Math.round((totalObtained / totalMarks) * 100) : 0;
    return { subject, percentage };
  });

  const weakSubjects = [
    ...new Set([
      ...attendanceBySubject.filter((item) => item.percentage < MIN_ATTENDANCE_PERCENT).map((item) => item.subject),
      ...subjectScores.filter((item) => item.percentage < 60).map((item) => item.subject)
    ])
  ];

  const strongestSubject = [...subjectScores].sort((left, right) => right.percentage - left.percentage)[0] || null;
  const weakestSubject = [...subjectScores].sort((left, right) => left.percentage - right.percentage)[0] || null;

  return {
    weakSubjects,
    strongestSubject,
    weakestSubject,
    monthlyFocus:
      weakSubjects.length > 0
        ? `Focus this month on ${weakSubjects.slice(0, 2).join(" and ")} with revision plus attendance recovery.`
        : `Keep your current momentum in ${student.course || student.department} and maintain consistency across subjects.`,
    riskLevel:
      weakSubjects.length >= 3 ? "High" : weakSubjects.length >= 1 ? "Moderate" : "Healthy"
  };
};

const buildTeacherAttentionList = (students, attendanceRecords, results) =>
  students
    .map((student) => {
      const studentAttendance = attendanceRecords.filter(
        (record) => String(record.student?._id || record.student) === String(student._id)
      );
      const studentResults = results.filter(
        (result) => String(result.student?._id || result.student) === String(student._id)
      );
      const attendanceSummary = buildAttendanceSummary(studentAttendance);
      const averageMarks =
        studentResults.length === 0
          ? null
          : Math.round(
              studentResults.reduce((sum, item) => {
                const totalMarks = Number(item.totalMarks || 0);
                const obtainedMarks = Number(item.marksObtained || 0);
                return sum + (totalMarks > 0 ? (obtainedMarks / totalMarks) * 100 : 0);
              }, 0) / studentResults.length
            );

      const isAttendanceRisk =
        attendanceSummary.totalClasses > 0 &&
        attendanceSummary.percentage <= MIN_ATTENDANCE_PERCENT + 5;
      const isResultRisk = averageMarks !== null && averageMarks < 60;

      if (!isAttendanceRisk && !isResultRisk) {
        return null;
      }

      return {
        ...serializeStudent(student),
        attendanceRisk: isAttendanceRisk,
        averageMarks,
        note: isAttendanceRisk
          ? `Attendance at ${attendanceSummary.percentage}%`
          : `Average marks at ${averageMarks}%`
      };
    })
    .filter(Boolean)
    .slice(0, 8);

const matchesNoticeForStudent = (notice, student) =>
  (notice.audience === "all" || notice.audience === "students") &&
  (!notice.section || notice.section === student.section) &&
  (!notice.course || notice.course === student.course || notice.course === student.department) &&
  (!notice.semester || notice.semester === student.semester);

const createStudentApprovalRequest = async (payload) => {
  const { name, email, password, department, course, section, rollNo, semester, phone } = payload;

  const [existingStudent, existingUser, existingRequest] = await Promise.all([
    Student.findOne({ email }),
    User.findOne({ email }),
    StudentRegistrationRequest.findOne({ email, status: "pending" })
  ]);

  if (existingStudent || existingUser) {
    return {
      ok: false,
      status: 400,
      message: "An account already exists for this email"
    };
  }

  if (existingRequest) {
    return {
      ok: false,
      status: 400,
      message: "A verification request is already pending for this email"
    };
  }

  await StudentRegistrationRequest.create({
    name,
    email,
    password,
    department,
    course: course || department,
    section: section || "A",
    rollNo: rollNo || "",
    semester: semester || 1,
    phone: phone || ""
  });

  return { ok: true };
};

export const getSuperAdminDashboard = async (_req, res) => {
  try {
    await ensureProfilesFromUsers();

    const [teachers, students, tasks, queries, pendingRequests, notices] = await Promise.all([
      Faculty.find().sort({ createdAt: -1 }),
      Student.find().sort({ createdAt: -1 }),
      Task.find().populate("student").sort({ createdAt: -1 }),
      Query.find({
        $or: [{ targetRole: "admin" }, { targetRole: { $exists: false } }]
      })
        .populate("student")
        .sort({ createdAt: -1 }),
      StudentRegistrationRequest.find({ status: "pending" }).sort({ createdAt: -1 }),
      Notice.find().sort({ createdAt: -1 })
    ]);

    return res.json({
      stats: {
        totalTeachers: teachers.length,
        totalStudents: students.length,
        totalTasks: tasks.length,
        openQueries: queries.filter((query) => query.status === "Open").length,
        pendingApprovals: pendingRequests.length
      },
      teachers: teachers.map(serializeTeacher),
      students: students.map(serializeStudent),
      tasks: tasks.map(serializeTask),
      queries: queries.map(serializeQuery),
      notices: notices.map(serializeNotice),
      pendingRequests: pendingRequests.map((request) => ({
        id: String(request._id),
        name: request.name,
        email: request.email,
        department: request.department,
        course: request.course,
        section: request.section,
        rollNo: request.rollNo,
        phone: request.phone,
        semester: request.semester,
        status: request.status
      }))
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createTeacher = async (req, res) => {
  try {
    const { name, email, department, designation, phone, qualification, password } = req.body;

    let user = await User.findOne({ email });
    if (user && user.role !== "teacher") {
      return res.status(400).json({ message: "This email already belongs to another role" });
    }

    if (!user) {
      user = await User.create({
        name,
        email,
        password: password || "teacher123",
        role: "teacher",
        referenceId: null
      });
    } else {
      user.name = name || user.name;
      if (password) {
        user.password = password;
      }
      await user.save();
    }

    const faculty = await upsertFacultyForUser(user, {
      name,
      department,
      designation: designation || "Teacher",
      phone: phone || "",
      qualification: qualification || ""
    });

    return res.status(201).json(serializeTeacher(faculty));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteTeacher = async (req, res) => {
  try {
    const faculty = await Faculty.findByIdAndDelete(req.params.id);

    if (!faculty) {
      return res.status(404).json({ message: "Teacher not found" });
    }

    await User.deleteOne({ email: faculty.email });
    return res.json({ message: "Teacher removed" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateTeacher = async (req, res) => {
  try {
    const faculty = await Faculty.findById(req.params.id);

    if (!faculty) {
      return res.status(404).json({ message: "Teacher not found" });
    }

    const { name, email, department, designation, phone, qualification } = req.body;

    if (email && email !== faculty.email) {
      const existingFaculty = await Faculty.findOne({ email });
      if (existingFaculty && String(existingFaculty._id) !== String(faculty._id)) {
        return res.status(400).json({ message: "Teacher email already exists" });
      }

      const existingUser = await User.findOne({ email });
      if (existingUser && String(existingUser.referenceId) !== String(faculty._id)) {
        return res.status(400).json({ message: "User already exists for this email" });
      }
    }

    const previousEmail = faculty.email;
    faculty.fullName = name ?? faculty.fullName;
    faculty.email = email ?? faculty.email;
    faculty.department = department ?? faculty.department;
    faculty.designation = designation ?? faculty.designation;
    faculty.phone = phone ?? faculty.phone;
    faculty.qualification = qualification ?? faculty.qualification;
    await faculty.save();

    const linkedUser = await User.findOne({ email: previousEmail });
    if (linkedUser) {
      linkedUser.name = faculty.fullName;
      linkedUser.email = faculty.email;
      await linkedUser.save();
    }

    return res.json(serializeTeacher(faculty));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createStudent = async (req, res) => {
  try {
    const { name, email, department, course, section, rollNo, semester, phone, result, password } = req.body;

    let user = await User.findOne({ email });
    if (user && user.role !== "student") {
      return res.status(400).json({ message: "This email already belongs to another role" });
    }

    if (!user) {
      user = await User.create({
        name,
        email,
        password: password || "student123",
        role: "student",
        referenceId: null
      });
    } else {
      user.name = name || user.name;
      if (password) {
        user.password = password;
      }
      await user.save();
    }

    const student = await upsertStudentForUser(user, {
      name,
      department,
      course: course || department,
      section: section || "A",
      rollNo: rollNo || `RN-${String(user._id).slice(-5)}`,
      semester: semester || 1,
      phone: phone || "",
      result: result || "Pending"
    });

    return res.status(201).json(serializeStudent(student));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const requestStudentRegistration = async (req, res) => {
  try {
    const result = await createStudentApprovalRequest(req.body);
    if (!result.ok) {
      return res.status(result.status).json({ message: result.message });
    }

    return res.status(201).json({
      message: "Signup request sent to super admin for verification"
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const approveStudentRegistration = async (req, res) => {
  try {
    const request = await StudentRegistrationRequest.findById(req.params.requestId);

    if (!request || request.status !== "pending") {
      return res.status(404).json({ message: "Pending request not found" });
    }

    let user = await User.findOne({ email: request.email });
    if (user && user.role !== "student") {
      return res.status(400).json({ message: "This email already belongs to another role" });
    }

    if (!user) {
      user = await User.create({
        name: request.name,
        email: request.email,
        password: request.password,
        role: "student",
        referenceId: null
      });
    }

    const student = await upsertStudentForUser(user, {
      name: request.name,
      department: request.department,
      course: request.course || request.department,
      section: request.section || "A",
      rollNo: request.rollNo || `RN-${String(user._id).slice(-5)}`,
      semester: request.semester,
      phone: request.phone || ""
    });

    request.status = "approved";
    request.reviewedAt = new Date();
    await request.save();

    return res.json({
      message: "Student verified and added successfully",
      student: serializeStudent(student)
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteStudent = async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    await Promise.all([
      User.deleteOne({ email: student.email }),
      Task.deleteMany({ student: student._id }),
      Query.deleteMany({ student: student._id })
    ]);

    return res.json({ message: "Student removed" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const {
      name,
      email,
      department,
      course,
      section,
      rollNo,
      semester,
      phone,
      result
    } = req.body;

    if (email && email !== student.email) {
      const existingStudent = await Student.findOne({ email });
      if (existingStudent && String(existingStudent._id) !== String(student._id)) {
        return res.status(400).json({ message: "Student email already exists" });
      }
    }

    const previousEmail = student.email;
    student.fullName = name ?? student.fullName;
    student.email = email ?? student.email;
    student.department = department ?? student.department;
    student.course = course ?? student.course;
    student.section = section ?? student.section;
    student.rollNo = rollNo ?? student.rollNo;
    student.semester = semester ?? student.semester;
    student.phone = phone ?? student.phone;
    student.result = result ?? student.result;
    await student.save();

    const linkedUser = await User.findOne({ email: previousEmail });
    if (linkedUser) {
      linkedUser.name = student.fullName;
      linkedUser.email = student.email;
      await linkedUser.save();
    }

    return res.json(serializeStudent(student));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getTeacherDashboard = async (req, res) => {
  try {
    await ensureProfilesFromUsers();

    const teacher = await getTeacherByUser(req.user);
    const teacherQueryFilter = teacher
      ? {
          $or: [
            { targetRole: "teacher", targetTeacher: teacher._id },
            {
              targetRole: "teacher",
              targetTeacher: null,
              targetTeacherName: teacher.fullName
            }
          ]
        }
      : { targetRole: "teacher" };
    const [students, tasks, queries, attendanceRecords, results, timetables, notices] = await Promise.all([
      Student.find().sort({ createdAt: -1 }),
      Task.find().populate("student").sort({ createdAt: -1 }),
      Query.find(teacherQueryFilter).populate("student").sort({ createdAt: -1 }),
      Attendance.find().populate("student").sort({ sessionDate: -1, createdAt: -1 }),
      Result.find().populate("student").sort({ examDate: -1, createdAt: -1 }),
      Timetable.find().sort({ createdAt: -1 }),
      Notice.find({
        $or: [
          { audience: "all" },
          { audience: "teachers" },
          { createdByRole: "teacher", teacher: teacher?._id || null }
        ]
      }).sort({ createdAt: -1 })
    ]);

    const todayLabel = new Date().toLocaleDateString("en-US", { weekday: "long" });
    const todayClasses = timetables.filter((item) =>
      item.day === todayLabel &&
      (!teacher || !item.teacher || String(item.teacher) === String(teacher._id))
    );
    const studentsNeedingAttention = buildTeacherAttentionList(students, attendanceRecords, results);

    return res.json({
      teacher: teacher ? serializeTeacher(teacher) : null,
      students: students.map(serializeStudent),
      tasks: tasks.map(serializeTask),
      queries: queries.map(serializeQuery),
      attendanceRecords: attendanceRecords.map(serializeAttendance),
      results: results.map(serializeResult),
      timetables: timetables.map(serializeTimetable),
      notices: notices.map(serializeNotice),
      workload: {
        todayClasses: todayClasses.map(serializeTimetable),
        pendingQueries: queries.filter((query) => query.status === "Open").length,
        uncheckedTasks: tasks.filter((task) => task.status === "Assigned").length,
        studentsNeedingAttention
      }
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const teacherCreateStudent = async (req, res) => {
  try {
    const result = await createStudentApprovalRequest(req.body);
    if (!result.ok) {
      return res.status(result.status).json({ message: result.message });
    }

    return res.status(201).json({
      message: "Student request submitted. Waiting for super admin approval."
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const assignTask = async (req, res) => {
  try {
    const { title, studentId, dueDate } = req.body;
    const [teacher, student] = await Promise.all([
      getTeacherByUser(req.user),
      Student.findById(studentId)
    ]);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const task = await Task.create({
      title,
      student: student._id,
      teacher: teacher?._id || null,
      teacherName: teacher?.fullName || req.user.name,
      dueDate
    });

    await task.populate("student");
    return res.status(201).json(serializeTask(task));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateAttendance = async (req, res) => {
  try {
    const teacher = await getTeacherByUser(req.user);
    const student = await Student.findById(req.params.studentId);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const { attendance, className, sessionDate, sessionTime } = req.body;
    const normalizedSessionDate = sessionDate || new Date().toISOString();
    const normalizedSessionTime = sessionTime || "09:00";
    const weekday = getWeekdayName(normalizedSessionDate);

    const matchingTimetable = await Timetable.findOne({
      section: student.section,
      day: weekday,
      subject: className || "General Class"
    });

    if (!matchingTimetable) {
      return res.status(400).json({
        message: "Attendance can only be marked for a timetable slot assigned to this student."
      });
    }

    if (
      !isTimeWithinRange(
        normalizedSessionTime,
        matchingTimetable.startTime,
        matchingTimetable.endTime
      )
    ) {
      return res.status(400).json({
        message: "Attendance time must match the student's timetable slot."
      });
    }

    if (teacher && matchingTimetable.teacher && String(matchingTimetable.teacher) !== String(teacher._id)) {
      return res.status(400).json({
        message: "You can only mark attendance for your own timetable slots."
      });
    }
    let record = await Attendance.findOne({
      student: student._id,
      className: className || "General Class",
      sessionDate: normalizedSessionDate,
      sessionTime: normalizedSessionTime
    });

    if (record) {
      record.teacher = teacher?._id || null;
      record.teacherName = teacher?.fullName || req.user.name;
      record.status = attendance;
      await record.save();
    } else {
      record = await Attendance.create({
        student: student._id,
        teacher: teacher?._id || null,
        teacherName: teacher?.fullName || req.user.name,
        className: className || "General Class",
        sessionDate: normalizedSessionDate,
        sessionTime: normalizedSessionTime,
        status: attendance
      });
    }

    const allRecords = await Attendance.find({ student: student._id });
    const summary = buildAttendanceSummary(allRecords);

    student.attendance = `${summary.percentage}%`;
    await student.save();

    await record.populate("student");
    return res.status(201).json({
      student: serializeStudent(student),
      record: serializeAttendance(record),
      summary
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const resolveStudentQuery = async (req, res) => {
  try {
    const { reply } = req.body;
    const query = await Query.findByIdAndUpdate(
      req.params.queryId,
      {
        reply: reply || "",
        status: "Resolved",
        resolvedAt: new Date()
      },
      { new: true }
    ).populate("student");

    if (!query) {
      return res.status(404).json({ message: "Query not found" });
    }

    return res.json(serializeQuery(query));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createResult = async (req, res) => {
  try {
    const teacher = await getTeacherByUser(req.user);
    const { studentId, semester, examName, subject, assessmentType, marksObtained, totalMarks, examDate } = req.body;
    const student = await Student.findById(studentId);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const obtained = Number(marksObtained);
    const total = Number(totalMarks);
    const percentage = total > 0 ? (obtained / total) * 100 : 0;
    const grade =
      percentage >= 90 ? "A+" : percentage >= 80 ? "A" : percentage >= 70 ? "B+" : percentage >= 60 ? "B" : percentage >= 50 ? "C" : "F";

    const result = await Result.create({
      student: student._id,
      teacher: teacher?._id || null,
      teacherName: teacher?.fullName || req.user.name,
      semester: Number(semester) || student.semester || 1,
      examName: examName || assessmentType,
      subject,
      assessmentType: assessmentType || "Class Test",
      marksObtained: obtained,
      totalMarks: total,
      grade,
      examDate: examDate || new Date()
    });

    const studentResults = await Result.find({ student: student._id });
    const latestAverage =
      studentResults.length === 0
        ? 0
        : Math.round(
            studentResults.reduce(
              (sum, item) => sum + (item.totalMarks > 0 ? (item.marksObtained / item.totalMarks) * 100 : 0),
              0
            ) / studentResults.length
          );

    student.result = `${latestAverage}% Avg`;
    await student.save();

    await result.populate("student");
    return res.status(201).json({
      result: serializeResult(result),
      student: serializeStudent(student)
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createTimetable = async (req, res) => {
  try {
    const teacher = await getTeacherByUser(req.user);
    const { course, section, subject, day, startTime, endTime, room } = req.body;

    const entry = await Timetable.create({
      teacher: teacher?._id || null,
      teacherName: teacher?.fullName || req.user.name,
      course,
      section,
      subject,
      day,
      startTime,
      endTime,
      room
    });

    return res.status(201).json(serializeTimetable(entry));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getStudentDashboard = async (req, res) => {
  try {
    await ensureProfilesFromUsers();

    const student = await getStudentByUser(req.user);

    if (!student) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    const [tasks, queries, attendanceRecords, results, timetables, teachers, notices] = await Promise.all([
      Task.find({ student: student._id }).populate("student").sort({ createdAt: -1 }),
      Query.find({ student: student._id }).populate("student").sort({ createdAt: -1 }),
      Attendance.find({ student: student._id })
        .populate("student")
        .sort({ sessionDate: -1, createdAt: -1 }),
      Result.find({ student: student._id }).populate("student").sort({ examDate: -1, createdAt: -1 }),
      Timetable.find({ section: student.section }).sort({ createdAt: -1 }),
      Faculty.find().sort({ fullName: 1 }),
      Notice.find().sort({ createdAt: -1 })
    ]);

    const attendanceSummary = buildAttendanceSummary(attendanceRecords);
    const performanceInsights = buildStudentPerformanceInsights(student, attendanceRecords, results);
    const riskAlerts = [];

    if (attendanceSummary.percentage < MIN_ATTENDANCE_PERCENT) {
      riskAlerts.push(
        `Attendance is at ${attendanceSummary.percentage}%. You need ${attendanceSummary.classesNeededForMinimum} more classes to reach exam eligibility.`
      );
    } else if (
      attendanceSummary.totalClasses > 0 &&
      attendanceSummary.percentage < MIN_ATTENDANCE_PERCENT + 5
    ) {
      riskAlerts.push(
        `Attendance is close to the eligibility threshold at ${attendanceSummary.percentage}%. Stay regular in upcoming classes.`
      );
    }

    if (performanceInsights.weakSubjects.length > 0) {
      riskAlerts.push(`Subjects needing attention: ${performanceInsights.weakSubjects.join(", ")}.`);
    }

    return res.json({
      student: serializeStudent(student),
      tasks: tasks.map(serializeTask),
      queries: queries.map(serializeQuery),
      attendanceRecords: attendanceRecords.map(serializeAttendance),
      attendanceSummary,
      results: results.map(serializeResult),
      timetables: timetables.map(serializeTimetable),
      teachers: teachers.map(serializeTeacher),
      notices: notices.filter((notice) => matchesNoticeForStudent(notice, student)).map(serializeNotice),
      performanceInsights,
      riskAlerts
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createStudentQuery = async (req, res) => {
  try {
    const student = await getStudentByUser(req.user);

    if (!student) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    const targetRole = req.body.targetRole === "teacher" ? "teacher" : "admin";
    let targetTeacher = null;
    let targetTeacherName = "";

    if (targetRole === "teacher") {
      if (!req.body.targetTeacherId) {
        return res.status(400).json({ message: "Please select a teacher for this query" });
      }

      const teacher = await Faculty.findById(req.body.targetTeacherId);
      if (!teacher) {
        return res.status(404).json({ message: "Selected teacher not found" });
      }

      targetTeacher = teacher._id;
      targetTeacherName = teacher.fullName;
    }

    const query = await Query.create({
      student: student._id,
      studentName: student.fullName,
      category: req.body.category,
      message: req.body.message,
      targetRole,
      targetTeacher,
      targetTeacherName
    });

    await query.populate("student");
    return res.status(201).json(serializeQuery(query));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createNotice = async (req, res) => {
  try {
    const teacher = req.user.role === "teacher" ? await getTeacherByUser(req.user) : null;

    const notice = await Notice.create({
      title: req.body.title,
      message: req.body.message,
      audience: req.body.audience || "students",
      course: req.body.course || "",
      section: req.body.section || "",
      semester: Number(req.body.semester) || 0,
      createdByRole: req.user.role,
      createdByName: req.user.name,
      teacher: teacher?._id || null
    });

    return res.status(201).json(serializeNotice(notice));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const askStudentChatbot = async (req, res) => {
  try {
    const { question, messages = [] } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ message: "Question is required" });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ message: "Gemini API key is not configured" });
    }

    const student = await getStudentByUser(req.user);

    if (!student) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    const subjectTimetables = await Timetable.find({ section: student.section }).sort({ day: 1, startTime: 1 });
    const subjectNames = [...new Set(subjectTimetables.map((item) => item.subject))];

    const academicProfile =
      `Student profile: ` +
      `Name: ${student.fullName}. ` +
      `Department: ${student.department}. ` +
      `Course: ${student.course || student.department}. ` +
      `Semester: ${student.semester}. ` +
      `Section: ${student.section || "N/A"}. ` +
      `Current subjects: ${subjectNames.join(", ") || "Not available"}.`;

    const assistantInstruction =
      `You are UniSphere's academic assistant for university students. ` +
      `Answer clearly, correctly, and in a student-friendly way. ` +
      `You can help with attendance, results, portal guidance, subject explanations, syllabus breakdowns, exam preparation, and practice questions. ` +
      `If the student asks for subject-wise questions, practice questions, viva questions, question papers, notes, or syllabus help, provide a structured academic response. ` +
      `If the student mentions MCA, generate MCA-appropriate content unless they specify another program. ` +
      `When generating questions, include a useful mix of easy, medium, and exam-style questions. ` +
      `If they ask for notes, provide crisp unit-wise revision notes. ` +
      `When helpful, format answers using short headings and bullet points. ` +
      `If the syllabus is not explicitly given, make a reasonable assumption based on the subject and say that it is an assumed outline. ` +
      `Do not say you cannot help unless the request is unsafe or unrelated.`;

    const contents = [
      {
        role: "user",
        parts: [
          {
            text: `${assistantInstruction}\n\n${academicProfile}`
          }
        ]
      },
      ...messages
        .filter((item) => item?.role && item?.text)
        .map((item) => ({
          role: item.role === "assistant" ? "model" : "user",
          parts: [{ text: item.text }]
        })),
      {
        role: "user",
        parts: [{ text: question }]
      }
    ];

    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents,
          generationConfig: {
            temperature: 0.6,
            topP: 0.9,
            maxOutputTokens: 1200
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const message =
        data?.error?.message || "Gemini request failed";
      return res.status(response.status).json({ message });
    }

    const answer =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text)
        .filter(Boolean)
        .join("\n")
        .trim() || "I could not generate a response right now.";

    return res.json({ answer });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
