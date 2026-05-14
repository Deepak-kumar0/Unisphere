export const serializeStudent = (student) => ({
  id: String(student._id),
  name: student.fullName,
  email: student.email,
  department: student.department,
  course: student.course,
  section: student.section,
  rollNo: student.rollNo || student.studentId,
  phone: student.phone,
  attendance: student.attendance,
  result: student.result,
  semester: student.semester
});

export const serializeTeacher = (teacher) => ({
  id: String(teacher._id),
  name: teacher.fullName,
  email: teacher.email,
  facultyId: teacher.facultyId,
  department: teacher.department,
  designation: teacher.designation,
  phone: teacher.phone,
  qualification: teacher.qualification
});

export const serializeAttendance = (record) => ({
  id: String(record._id),
  studentId: String(record.student?._id || record.student),
  className: record.className,
  teacherName: record.teacherName,
  status: record.status,
  date: new Date(record.sessionDate).toISOString(),
  time: record.sessionTime
});

export const serializeResult = (result) => ({
  id: String(result._id),
  studentId: String(result.student?._id || result.student),
  studentName: result.student?.fullName || "",
  teacherName: result.teacherName,
  semester: result.semester || 1,
  examName: result.examName,
  subject: result.subject,
  assessmentType: result.assessmentType || result.examName,
  marksObtained: result.marksObtained,
  totalMarks: result.totalMarks,
  grade: result.grade,
  examDate: new Date(result.examDate).toISOString()
});

export const serializeTask = (task) => ({
  id: String(task._id),
  title: task.title,
  studentId: String(task.student?._id || task.student),
  studentName: task.student?.fullName || "",
  teacherName: task.teacherName,
  dueDate: task.dueDate,
  status: task.status
});

export const serializeQuery = (query) => ({
  id: String(query._id),
  studentId: String(query.student?._id || query.student),
  studentName: query.studentName,
  category: query.category,
  message: query.message,
  targetRole: query.targetRole || "admin",
  targetTeacherId: query.targetTeacher ? String(query.targetTeacher) : "",
  targetTeacherName: query.targetTeacherName || "",
  reply: query.reply || "",
  status: query.status
});

export const serializeTimetable = (entry) => ({
  id: String(entry._id),
  teacherId: entry.teacher ? String(entry.teacher) : "",
  teacherName: entry.teacherName,
  course: entry.course,
  section: entry.section,
  subject: entry.subject,
  day: entry.day,
  startTime: entry.startTime,
  endTime: entry.endTime,
  room: entry.room
});

export const serializeNotice = (notice) => ({
  id: String(notice._id),
  title: notice.title,
  message: notice.message,
  audience: notice.audience,
  course: notice.course || "",
  section: notice.section || "",
  semester: notice.semester || 0,
  createdByRole: notice.createdByRole,
  createdByName: notice.createdByName,
  createdAt: notice.createdAt ? new Date(notice.createdAt).toISOString() : new Date().toISOString()
});
