import { useEffect, useMemo, useState } from "react";
import {
  approveStudentRequest,
  bootstrapDemoRequest,
  createAdminSignupRequest,
  createAdminNoticeRequest,
  createStudentByAdminRequest,
  updateStudentByAdminRequest,
  createStudentChatRequest,
  createStudentByTeacherRequest,
  updateStudentByTeacherRequest,
  createStudentQueryRequest,
  createResultRequest,
  createTaskRequest,
  createTeacherNoticeRequest,
  createTeacherRequest,
  createTimetableRequest,
  deleteStudentRequest,
  deleteTeacherRequest,
  fetchDashboardByRole,
  loginRequest,
  markAttendanceRequest,
  resolveQueryRequest,
  setAuthToken,
  updateTeacherRequest
} from "./api";
import {
  landingHighlights,
  landingStats,
  loginAccounts,
  seedAttendanceRecords,
  seedQueries,
  seedResults,
  seedStudents,
  seedTasks,
  seedNotices,
  seedTimetables,
  seedTeachers
} from "./data";

const defaultLoginForm = {
  role: "super_admin",
  email: "",
  password: ""
};

function App() {
  const [screen, setScreen] = useState("landing");
  const [theme, setTheme] = useState("light");
  const [loginForm, setLoginForm] = useState(defaultLoginForm);
  const [authError, setAuthError] = useState("");
  const [statusMessage, setStatusMessage] = useState("Ready to sign in");
  const [isBusy, setIsBusy] = useState(false);
  const [backendMode, setBackendMode] = useState(false);
  const [localAuthAccounts, setLocalAuthAccounts] = useState(loginAccounts);
  const [teachers, setTeachers] = useState(seedTeachers);
  const [students, setStudents] = useState(seedStudents);
  const [tasks, setTasks] = useState(seedTasks);
  const [queries, setQueries] = useState(seedQueries);
  const [notices, setNotices] = useState(seedNotices);
  const [attendanceRecords, setAttendanceRecords] = useState(seedAttendanceRecords);
  const [results, setResults] = useState(seedResults);
  const [timetables, setTimetables] = useState(seedTimetables);
  const [teacherProfile, setTeacherProfile] = useState(seedTeachers[0]);
  const [attendanceSummary, setAttendanceSummary] = useState({
    totalClasses: seedAttendanceRecords.length,
    attendedClasses: seedAttendanceRecords.filter((item) => item.status === "Present").length,
    absentClasses: seedAttendanceRecords.filter((item) => item.status === "Absent").length,
    percentage: 67,
    minimumRequired: 75,
    classesNeededForMinimum: 1
  });
  const [pendingRequests, setPendingRequests] = useState([]);
  const [chatMessages, setChatMessages] = useState([
    {
      id: "CHAT-1",
      role: "assistant",
      text: "Hello! I can help with attendance, results, syllabus topics, MCA subjects, and practice questions."
    }
  ]);
  const [isChatBusy, setIsChatBusy] = useState(false);
  const [chatbotStatus, setChatbotStatus] = useState("Gemini not connected yet.");
  const [teacherWorkload, setTeacherWorkload] = useState({
    todayClasses: [],
    pendingQueries: 0,
    uncheckedTasks: 0,
    studentsNeedingAttention: []
  });
  const [studentRiskAlerts, setStudentRiskAlerts] = useState([]);
  const [studentPerformanceInsights, setStudentPerformanceInsights] = useState({
    weakSubjects: [],
    strongestSubject: null,
    weakestSubject: null,
    monthlyFocus: "",
    riskLevel: "Healthy"
  });
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState("");

  const dashboardStats = useMemo(
    () => ({
        totalTeachers: teachers.length,
        totalStudents: students.length,
        totalTasks: tasks.length,
        openQueries: queries.filter((query) => query.status === "Open").length,
        pendingApprovals: pendingRequests.length
      }),
    [teachers, students, tasks, queries, pendingRequests]
  );

  const syncDashboard = async (role, authToken) => {
    try {
      setAuthToken(authToken);
      const { data } = await fetchDashboardByRole(role);

      if (role === "super_admin") {
        setTeachers(data.teachers || []);
        setStudents(data.students || []);
        setTasks(data.tasks || []);
        setQueries(data.queries || []);
        setNotices(data.notices || []);
        setPendingRequests(data.pendingRequests || []);
        setAttendanceRecords(data.attendanceRecords || []);
        setResults(data.results || []);
        setTimetables(data.timetables || []);
      }

      if (role === "teacher") {
        setTeacherProfile(data.teacher || teacherProfile);
        setStudents(data.students || []);
        setTasks(data.tasks || []);
        setQueries(data.queries || []);
        setNotices(data.notices || []);
        setAttendanceRecords(data.attendanceRecords || []);
        setResults(data.results || []);
        setTimetables(data.timetables || []);
        setTeacherWorkload(
          data.workload || {
            todayClasses: [],
            pendingQueries: 0,
            uncheckedTasks: 0,
            studentsNeedingAttention: []
          }
        );
      }

      if (role === "student") {
        setStudents(data.student ? [data.student] : students);
        setTasks(data.tasks || []);
        setQueries(data.queries || []);
        setNotices(data.notices || []);
        setAttendanceRecords(data.attendanceRecords || []);
        setResults(data.results || []);
        setTimetables(data.timetables || []);
        setTeachers(data.teachers || []);
        setStudentRiskAlerts(data.riskAlerts || []);
        setStudentPerformanceInsights(
          data.performanceInsights || {
            weakSubjects: [],
            strongestSubject: null,
            weakestSubject: null,
            monthlyFocus: "",
            riskLevel: "Healthy"
          }
        );
        setAttendanceSummary(
          data.attendanceSummary || {
            totalClasses: 0,
            attendedClasses: 0,
            absentClasses: 0,
            percentage: 0,
            minimumRequired: 75,
            classesNeededForMinimum: 0
          }
        );
      }

      setBackendMode(true);
      setStatusMessage("Connected to backend data");
      if (role === "student") {
        setChatbotStatus("Gemini ready through backend connection.");
      }
    } catch (_error) {
      setBackendMode(false);
      setStatusMessage("Backend unavailable, using local app data");
      if (role === "student") {
        setChatbotStatus("Backend unavailable. Chatbot is using local study help.");
      }
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setIsBusy(true);
    setAuthError("");

    try {
      const { data } = await loginRequest(loginForm);
      setCurrentUser(data);
      setToken(data.token);
      setScreen("dashboard");
      await syncDashboard(data.role, data.token);
    } catch (error) {
      const demoAccount = localAuthAccounts.find(
        (item) =>
          item.role === loginForm.role &&
          item.email === loginForm.email &&
          item.password === loginForm.password
      );

      if (!demoAccount) {
        setAuthError(
          error?.response?.data?.message || "Invalid login details for the selected role."
        );
        setIsBusy(false);
        return;
      }

      setCurrentUser(demoAccount);
      if (demoAccount.role === "teacher") {
        setTeacherProfile(
          seedTeachers.find((item) => item.email === demoAccount.email) || seedTeachers[0]
        );
      }
      setToken("");
      setAuthToken("");
      setBackendMode(false);
      setStatusMessage("Using local access mode");
      if (demoAccount.role === "student") {
        setChatbotStatus("Logged in with local demo mode. Gemini is not active.");
      }
      setScreen("dashboard");
    }

    setIsBusy(false);
  };

  const handleLogout = () => {
    setAuthToken("");
    setToken("");
    setCurrentUser(null);
    setTeacherProfile(seedTeachers[0]);
    setChatbotStatus("Gemini not connected yet.");
    setScreen("landing");
    setLoginForm(defaultLoginForm);
    setBackendMode(false);
    setStatusMessage("Ready to sign in");
  };

  const handleBootstrapDemo = async () => {
    setIsBusy(true);
    try {
      await bootstrapDemoRequest();
      setStatusMessage("Backend demo accounts created");
      setBackendMode(true);
    } catch (_error) {
      setStatusMessage("Could not reach backend bootstrap endpoint");
    }
    setIsBusy(false);
  };

  const addTeacher = async (teacher) => {
    if (backendMode && token) {
      await createTeacherRequest(teacher);
      await syncDashboard("super_admin", token);
      return;
    }

    setTeachers((current) => [{ id: `T-${Date.now()}`, ...teacher }, ...current]);
    setLocalAuthAccounts((current) => [
      ...current,
      {
        role: "teacher",
        label: "Teacher",
        name: teacher.name,
        email: teacher.email,
        password: teacher.password
      }
    ]);
  };

  const updateTeacher = async (teacherId, teacherPayload) => {
    if (backendMode && token) {
      await updateTeacherRequest(teacherId, teacherPayload);
      await syncDashboard("super_admin", token);
      return;
    }

    setTeachers((current) =>
      current.map((teacher) =>
        teacher.id === teacherId
          ? {
              ...teacher,
              ...teacherPayload
            }
          : teacher
      )
    );
  };

  const removeTeacher = async (teacherId) => {
    if (backendMode && token) {
      await deleteTeacherRequest(teacherId);
      await syncDashboard("super_admin", token);
      return;
    }

    setTeachers((current) => current.filter((teacher) => teacher.id !== teacherId));
    const removedTeacher = teachers.find((teacher) => teacher.id === teacherId);
    if (removedTeacher) {
      setLocalAuthAccounts((current) =>
        current.filter(
          (account) => !(account.role === "teacher" && account.email === removedTeacher.email)
        )
      );
    }
  };

  const addStudent = async (student, createdBy = "super_admin") => {
    if (backendMode && token) {
      if (createdBy === "teacher") {
        await createStudentByTeacherRequest(student);
        setStatusMessage("Student request sent to admin for approval");
      } else {
        await createStudentByAdminRequest(student);
      }

      await syncDashboard(currentUser.role, token);
      return;
    }

    if (createdBy === "teacher") {
      setPendingRequests((current) => [
        {
          id: `REQ-${Date.now()}`,
          name: student.name,
          email: student.email,
          department: student.department,
          course: student.course,
          section: student.section,
          rollNo: student.rollNo,
          semester: student.semester || 1,
          phone: student.phone,
          status: "pending"
        },
        ...current
      ]);
      setStatusMessage("Student request sent to admin for approval");
      return;
    }

    setStudents((current) => [
      {
        id: `S-${Date.now()}`,
        attendance: "Pending",
        result: student.result || "Pending",
        ...student
      },
      ...current
    ]);
    if (student.password) {
      setLocalAuthAccounts((current) => [
        ...current,
        {
          role: "student",
          label: "Student",
          name: student.name,
          email: student.email,
          password: student.password
        }
      ]);
    }
  };

  const removeStudent = async (studentId) => {
    if (backendMode && token) {
      await deleteStudentRequest(studentId);
      await syncDashboard("super_admin", token);
      return;
    }

    setStudents((current) => current.filter((student) => student.id !== studentId));
    setTasks((current) => current.filter((task) => task.studentId !== studentId));
    setQueries((current) => current.filter((query) => query.studentId !== studentId));
    const removedStudent = students.find((student) => student.id === studentId);
    if (removedStudent) {
      setLocalAuthAccounts((current) =>
        current.filter(
          (account) => !(account.role === "student" && account.email === removedStudent.email)
        )
      );
    }
  };

  const updateStudent = async (studentId, studentPayload) => {
    if (backendMode && token) {
      if (currentUser?.role === "teacher") {
        await updateStudentByTeacherRequest(studentId, studentPayload);
      } else {
        await updateStudentByAdminRequest(studentId, studentPayload);
      }

      await syncDashboard(currentUser.role, token);
      return;
    }

    setStudents((current) =>
      current.map((student) =>
        student.id === studentId
          ? {
              ...student,
              ...studentPayload
            }
          : student
      )
    );
  };

  const submitAdminSignup = async (form) => {
    setIsBusy(true);

    try {
      await createAdminSignupRequest(form);
      setLocalAuthAccounts((current) => [
        ...current,
        {
          role: "super_admin",
          label: "Super Admin",
          name: form.name,
          email: form.email,
          password: form.password
        }
      ]);
      setStatusMessage("Super admin account created. Please log in.");
      setLoginForm({
        role: "super_admin",
        email: form.email,
        password: form.password
      });
      setScreen("login");
    } catch (_error) {
      setLocalAuthAccounts((current) => [
        ...current,
        {
          role: "super_admin",
          label: "Super Admin",
          name: form.name,
          email: form.email,
          password: form.password
        }
      ]);
      setStatusMessage("Backend unavailable, super admin created in local mode.");
      setLoginForm({
        role: "super_admin",
        email: form.email,
        password: form.password
      });
      setScreen("login");
    }

    setIsBusy(false);
  };

  const approvePendingStudent = async (requestId) => {
    if (backendMode && token) {
      await approveStudentRequest(requestId);
      await syncDashboard("super_admin", token);
      return;
    }

    const request = pendingRequests.find((item) => item.id === requestId);

    if (!request) {
      return;
    }

    setStudents((current) => [
      {
        id: `S-${Date.now()}`,
        name: request.name,
        email: request.email,
        department: request.department,
        course: request.course,
        section: request.section,
        rollNo: request.rollNo,
        semester: request.semester,
        phone: request.phone,
        attendance: "Pending",
        result: "Pending"
      },
      ...current
    ]);
    setPendingRequests((current) => current.filter((item) => item.id !== requestId));
  };

  const assignTask = async (task) => {
    if (backendMode && token) {
      await createTaskRequest(task);
      await syncDashboard("teacher", token);
      return;
    }

    setTasks((current) => [
      { id: `TASK-${Date.now()}`, status: "Assigned", ...task },
      ...current
    ]);
  };

  const addNotice = async (notice, createdBy = "super_admin") => {
    if (backendMode && token) {
      if (createdBy === "teacher") {
        await createTeacherNoticeRequest(notice);
        await syncDashboard("teacher", token);
      } else {
        await createAdminNoticeRequest(notice);
        await syncDashboard("super_admin", token);
      }
      return;
    }

    setNotices((current) => [
      {
        id: `N-${Date.now()}`,
        createdAt: new Date().toISOString(),
        createdByRole: createdBy,
        createdByName: currentUser?.name || "User",
        ...notice
      },
      ...current
    ]);
  };

  const addTimetable = async (entry) => {
    if (backendMode && token) {
      await createTimetableRequest(entry);
      await syncDashboard("teacher", token);
      return;
    }

    setTimetables((current) => [
      {
        id: `TT-${Date.now()}`,
        teacherId: currentUser?.id || "",
        teacherName: currentUser?.name || "Teacher",
        ...entry
      },
      ...current
    ]);
  };

  const addResult = async (resultPayload) => {
    if (backendMode && token) {
      await createResultRequest(resultPayload);
      await syncDashboard("teacher", token);
      return;
    }

    const obtained = Number(resultPayload.marksObtained);
    const total = Number(resultPayload.totalMarks);
    const percentage = total > 0 ? (obtained / total) * 100 : 0;
    const grade =
      percentage >= 90 ? "A+" : percentage >= 80 ? "A" : percentage >= 70 ? "B+" : percentage >= 60 ? "B" : percentage >= 50 ? "C" : "F";

    setResults((current) => [
      {
        id: `RES-${Date.now()}`,
        studentId: resultPayload.studentId,
        studentName:
          students.find((student) => student.id === resultPayload.studentId)?.name || "Student",
        teacherName: currentUser?.name || "Teacher",
        semester: Number(resultPayload.semester) || 1,
        examName: resultPayload.examName || resultPayload.assessmentType,
        subject: resultPayload.subject,
        assessmentType: resultPayload.assessmentType,
        marksObtained: obtained,
        totalMarks: total,
        grade,
        examDate: resultPayload.examDate
      },
      ...current
    ]);
  };

  const markAttendance = async (studentId, attendance, sessionDetails) => {
    const now = new Date();
    const payload = {
      attendance,
      className: sessionDetails.className || "General Class",
      sessionDate: sessionDetails.sessionDate || now.toISOString(),
      sessionTime:
        sessionDetails.sessionTime ||
        now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })
    };

    const selectedStudent = students.find((item) => item.id === studentId);
    const matchingLocalSlot = buildAttendanceSlotsForStudent(
      selectedStudent,
      timetables,
      payload.sessionDate,
      teacherProfile || currentUser
    ).find(
      (slot) => slot.subject === payload.className && slot.startTime === payload.sessionTime
    );

    if (!matchingLocalSlot && (!backendMode || !token)) {
      setStatusMessage("Attendance can only be marked for the student's timetable slot.");
      return;
    }

    if (backendMode && token) {
      try {
        await markAttendanceRequest(studentId, payload);
        await syncDashboard("teacher", token);
      } catch (error) {
        setStatusMessage(
          error?.response?.data?.message ||
            "Attendance could not be marked for this student and timetable slot."
        );
      }
      return;
    }

    const student = students.find((item) => item.id === studentId);
    const existingRecord = attendanceRecords.find(
      (record) =>
        record.studentId === studentId &&
        record.className === payload.className &&
        record.date === payload.sessionDate &&
        record.time === payload.sessionTime
    );

    const nextRecords = existingRecord
      ? attendanceRecords.map((record) =>
          record.id === existingRecord.id
            ? {
                ...record,
                teacherName: currentUser?.name || "Teacher",
                status: attendance
              }
            : record
        )
      : [
          {
            id: `ATT-${Date.now()}`,
            studentId,
            className: payload.className,
            teacherName: currentUser?.name || "Teacher",
            status: attendance,
            date: payload.sessionDate,
            time: payload.sessionTime
          },
          ...attendanceRecords
        ];

    setAttendanceRecords(nextRecords);

    const studentRecords = nextRecords.filter((record) => record.studentId === studentId);
    const attendedClasses = studentRecords.filter((record) => record.status === "Present").length;
    const totalClasses = studentRecords.length;
    const percentage = totalClasses === 0 ? 0 : Math.round((attendedClasses / totalClasses) * 100);

    setStudents((current) =>
      current.map((student) =>
        student.id === studentId ? { ...student, attendance: `${percentage}%` } : student
      )
    );

    if (currentUser?.role === "student" && student?.email === currentUser.email) {
      setAttendanceSummary(buildLocalAttendanceSummary(studentRecords));
    }
  };

  const addQuery = async (query) => {
    if (backendMode && token) {
      await createStudentQueryRequest(query);
      await syncDashboard("student", token);
      return;
    }

    setQueries((current) => [
      { id: `Q-${Date.now()}`, status: "Open", ...query },
      ...current
    ]);
  };

  const resolveQuery = async (queryId, reply) => {
    if (backendMode && token) {
      await resolveQueryRequest(queryId, { reply });
      await syncDashboard("teacher", token);
      return;
    }

    setQueries((current) =>
      current.map((query) =>
        query.id === queryId ? { ...query, reply: reply || "", status: "Resolved" } : query
      )
    );
  };

  const askStudentAssistant = async (question) => {
    const userMessage = {
      id: `CHAT-U-${Date.now()}`,
      role: "user",
      text: question
    };

    const nextMessages = [...chatMessages, userMessage];
    setChatMessages(nextMessages);
    setIsChatBusy(true);

    if (backendMode && token) {
      try {
        const { data } = await createStudentChatRequest({
          question,
          messages: nextMessages.map((message) => ({
            role: message.role,
            text: message.text
          }))
        });

        setChatMessages((current) => [
          ...current,
          {
            id: `CHAT-A-${Date.now()}`,
            role: "assistant",
            text: data.answer
          }
        ]);
        setChatbotStatus("Gemini is answering through the backend.");
        setIsChatBusy(false);
        return;
      } catch (error) {
        const fallbackReason =
          error?.response?.data?.message || "Gemini/backend is unavailable right now.";
        setChatMessages((current) => [
          ...current,
          {
            id: `CHAT-A-${Date.now()}`,
            role: "assistant",
            text: `${buildFallbackChatAnswer(question)}\n\nNote: ${fallbackReason}`
          }
        ]);
        setChatbotStatus("Gemini failed. Local study helper is answering instead.");
        setIsChatBusy(false);
        return;
      }
    }

    setChatMessages((current) => [
      ...current,
      {
        id: `CHAT-A-${Date.now()}`,
        role: "assistant",
        text: buildFallbackChatAnswer(question)
      }
    ]);
    setChatbotStatus("Backend not connected. Local study helper is answering.");
    setIsChatBusy(false);
  };

  const currentStudent =
    students.find((item) => item.email === currentUser?.email) ||
    students[0] ||
    (currentUser?.role === "student" ? buildFallbackStudentProfile(currentUser) : null);
  const effectiveAttendanceSummary =
    backendMode && token
      ? attendanceSummary
      : buildLocalAttendanceSummary(
          attendanceRecords.filter((record) => record.studentId === currentStudent?.id)
        );
  const effectivePerformanceInsights =
    backendMode && token
      ? studentPerformanceInsights
      : buildLocalStudentPerformanceInsights(
          currentStudent,
          attendanceRecords.filter((record) => record.studentId === currentStudent?.id),
          results.filter((result) => result.studentId === currentStudent?.id)
        );
  const effectiveRiskAlerts =
    backendMode && token
      ? studentRiskAlerts
      : buildLocalRiskAlerts(effectiveAttendanceSummary, effectivePerformanceInsights);
  const visibleStudentNotices = currentStudent
    ? notices.filter((notice) => matchesStudentNoticeLocal(notice, currentStudent))
    : [];
  const effectiveTeacherWorkload =
    backendMode && token
      ? teacherWorkload
      : buildLocalTeacherWorkload(
          teacherProfile || currentUser,
          timetables,
          queries,
          tasks,
          students,
          attendanceRecords,
          results
        );
  const visibleTeacherNotices = notices.filter((notice) =>
    matchesTeacherNoticeLocal(notice, teacherProfile || currentUser)
  );

  return (
    <div className="page-shell" data-theme={theme}>
      <header className="topbar">
        <div className="topbar__inner">
          <div className="brand">
            <span className="brand__mark">U</span>
            <div>
              <strong>UniSphere</strong>
              <p>University Management System</p>
            </div>
          </div>

          <div className="topbar__actions">
            <button
              type="button"
              className="outline-button"
              onClick={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
            >
              {theme === "light" ? "Dark Theme" : "Light Theme"}
            </button>
            {screen !== "landing" && !currentUser ? (
              <button
                type="button"
                className="outline-button"
                onClick={() => setScreen("landing")}
              >
                Back to Home
              </button>
            ) : null}

            {currentUser ? (
              <>
                <span className="user-pill">{currentUser.name}</span>
                <button type="button" className="solid-button" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="outline-button"
                  onClick={() => {
                    setLoginForm(defaultLoginForm);
                    setScreen("login");
                  }}
                >
                  Login
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {screen === "landing" ? (
        <LandingPage
          onOpenLogin={(role) => {
            const account = loginAccounts.find((item) => item.role === role);
            setLoginForm({
              role,
              email: account?.email || "",
              password: account?.password || ""
            });
            setScreen("login");
          }}
        />
      ) : null}

      {screen === "login" ? (
        <LoginPage
          loginForm={loginForm}
          setLoginForm={setLoginForm}
          authError={authError}
          isBusy={isBusy}
          onSubmit={handleLogin}
        />
      ) : null}

      {screen === "admin-signup" ? (
        <AdminSignupPage isBusy={isBusy} onSubmit={submitAdminSignup} />
      ) : null}

      {screen === "dashboard" && currentUser?.role === "super_admin" ? (
        <SuperAdminDashboard
          stats={dashboardStats}
          teachers={teachers}
          students={students}
          tasks={tasks}
          queries={queries}
          notices={notices}
          pendingRequests={pendingRequests}
          onAddTeacher={addTeacher}
          onUpdateTeacher={updateTeacher}
          onRemoveTeacher={removeTeacher}
          onAddStudent={(student) => addStudent(student, "super_admin")}
          onUpdateStudent={updateStudent}
          onRemoveStudent={removeStudent}
          onApprovePendingStudent={approvePendingStudent}
          onAddNotice={(notice) => addNotice(notice, "super_admin")}
        />
      ) : null}

      {screen === "dashboard" && currentUser?.role === "teacher" ? (
        <TeacherDashboard
          teacher={teacherProfile || currentUser}
          students={students}
          tasks={tasks}
          queries={queries}
          notices={visibleTeacherNotices}
          attendanceRecords={attendanceRecords}
          results={results}
          timetables={timetables}
          workload={effectiveTeacherWorkload}
          onAddStudent={(student) => addStudent(student, "teacher")}
          onUpdateStudent={updateStudent}
          onAssignTask={assignTask}
          onAddNotice={(notice) => addNotice(notice, "teacher")}
          onAddTimetable={addTimetable}
          onAddResult={addResult}
          onMarkAttendance={markAttendance}
          onResolveQuery={resolveQuery}
        />
      ) : null}

      {screen === "dashboard" && currentUser?.role === "student" ? (
        <StudentDashboard
          student={currentStudent}
          teachers={teachers}
          tasks={tasks}
          queries={queries}
          notices={visibleStudentNotices}
          attendanceRecords={attendanceRecords}
          results={results}
          timetables={timetables}
          chatMessages={chatMessages}
          isChatBusy={isChatBusy}
          chatbotStatus={chatbotStatus}
          performanceInsights={effectivePerformanceInsights}
          riskAlerts={effectiveRiskAlerts}
          attendanceSummary={effectiveAttendanceSummary}
          onAskAssistant={askStudentAssistant}
          onAddQuery={addQuery}
        />
      ) : null}
    </div>
  );
}

function buildLocalAttendanceSummary(records) {
  const totalClasses = records.length;
  const attendedClasses = records.filter((record) => record.status === "Present").length;
  const absentClasses = totalClasses - attendedClasses;
  const percentage = totalClasses === 0 ? 0 : Math.round((attendedClasses / totalClasses) * 100);
  const minimumRequired = 75;

  let classesNeededForMinimum = 0;
  if (totalClasses > 0 && percentage < minimumRequired) {
    classesNeededForMinimum = Math.max(
      0,
      Math.ceil(
        (minimumRequired * totalClasses - 100 * attendedClasses) / (100 - minimumRequired)
      )
    );
  }

  return {
    totalClasses,
    attendedClasses,
    absentClasses,
    percentage,
    minimumRequired,
    classesNeededForMinimum
  };
}

function buildLocalStudentPerformanceInsights(student, attendanceRecords, studentResults) {
  const attendanceBySubject = Object.entries(buildAttendanceBySubject(attendanceRecords)).map(
    ([subject, summary]) => ({
      subject,
      percentage: summary.percentage
    })
  );

  const resultScores = Object.entries(
    studentResults.reduce((accumulator, result) => {
      if (!accumulator[result.subject]) {
        accumulator[result.subject] = { obtained: 0, total: 0 };
      }

      accumulator[result.subject].obtained += Number(result.marksObtained || 0);
      accumulator[result.subject].total += Number(result.totalMarks || 0);
      return accumulator;
    }, {})
  ).map(([subject, totals]) => ({
    subject,
    percentage: totals.total > 0 ? Math.round((totals.obtained / totals.total) * 100) : 0
  }));

  const weakSubjects = [
    ...new Set([
      ...attendanceBySubject
        .filter((item) => item.percentage > 0 && item.percentage < 75)
        .map((item) => item.subject),
      ...resultScores.filter((item) => item.percentage > 0 && item.percentage < 60).map((item) => item.subject)
    ])
  ];

  const rankedSubjects = [...resultScores].sort((left, right) => right.percentage - left.percentage);
  const strongestSubject = rankedSubjects[0] || null;
  const weakestSubject = [...rankedSubjects].reverse()[0] || null;
  const focusTargets = weakSubjects.slice(0, 2);

  return {
    weakSubjects,
    strongestSubject,
    weakestSubject,
    monthlyFocus:
      focusTargets.length > 0
        ? `Give extra revision time to ${focusTargets.join(" and ")} and stay regular in those classes this month.`
        : `You are stable right now in ${student?.course || student?.department || "your course"}. Keep revising weekly to maintain the trend.`,
    riskLevel: weakSubjects.length >= 3 ? "High" : weakSubjects.length >= 1 ? "Moderate" : "Healthy"
  };
}

function buildLocalRiskAlerts(summary, performanceInsights) {
  const alerts = [];

  if (summary.percentage < summary.minimumRequired) {
    alerts.push(
      `Attendance is at ${summary.percentage}%. You need ${summary.classesNeededForMinimum} more classes to reach exam eligibility.`
    );
  } else if (summary.percentage < summary.minimumRequired + 5 && summary.totalClasses > 0) {
    alerts.push(
      `Attendance is close to the minimum threshold at ${summary.percentage}%. Stay regular to remain exam-eligible.`
    );
  }

  if (performanceInsights.weakSubjects.length > 0) {
    alerts.push(`Subjects needing attention: ${performanceInsights.weakSubjects.join(", ")}.`);
  }

  if (alerts.length === 0 && summary.totalClasses > 0) {
    alerts.push("Attendance and academic performance are both in a healthy range right now.");
  }

  return alerts;
}

function buildLocalTeacherWorkload(
  teacher,
  timetables,
  queries,
  tasks,
  students,
  attendanceRecords,
  results
) {
  const todayLabel = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const teacherName = teacher?.name || teacher?.fullName || "";
  const teacherId = teacher?.id || "";
  const todayClasses = timetables.filter(
    (slot) =>
      slot.day === todayLabel &&
      (!teacher ||
        !slot.teacherId ||
        slot.teacherId === teacherId ||
        slot.teacherName === teacherName)
  );

  const pendingQueries = queries.filter((query) => query.status === "Open").length;
  const uncheckedTasks = tasks.filter((task) => task.status === "Assigned").length;
  const studentsNeedingAttention = students
    .map((student) => {
      const studentAttendance = attendanceRecords.filter((record) => record.studentId === student.id);
      const studentResults = results.filter((result) => result.studentId === student.id);
      const summary = buildLocalAttendanceSummary(studentAttendance);
      const averageMarks =
        studentResults.length === 0
          ? null
          : Math.round(
              studentResults.reduce((sum, result) => {
                const totalMarks = Number(result.totalMarks || 0);
                const obtainedMarks = Number(result.marksObtained || 0);
                return sum + (totalMarks > 0 ? (obtainedMarks / totalMarks) * 100 : 0);
              }, 0) / studentResults.length
            );

      const attendanceRisk = summary.totalClasses > 0 && summary.percentage <= 80;
      const resultRisk = averageMarks !== null && averageMarks < 60;

      if (!attendanceRisk && !resultRisk) {
        return null;
      }

      return {
        ...student,
        attendance: summary.totalClasses > 0 ? `${summary.percentage}%` : student.attendance,
        result: averageMarks !== null ? `${averageMarks}% Avg` : student.result,
        note: attendanceRisk
          ? `Attendance is close to the minimum at ${summary.percentage}%`
          : `Average marks are currently ${averageMarks}%`
      };
    })
    .filter(Boolean)
    .slice(0, 8);

  return {
    todayClasses,
    pendingQueries,
    uncheckedTasks,
    studentsNeedingAttention
  };
}

function matchesStudentNoticeLocal(notice, student) {
  return (
    (notice.audience === "all" || notice.audience === "students") &&
    (!notice.section || notice.section === student.section) &&
    (!notice.course ||
      notice.course === student.course ||
      notice.course === student.department) &&
    (!notice.semester || Number(notice.semester) === Number(student.semester))
  );
}

function matchesTeacherNoticeLocal(notice, teacher) {
  return (
    notice.audience === "all" ||
    notice.audience === "teachers" ||
    (notice.createdByRole === "teacher" &&
      notice.createdByName === (teacher?.name || teacher?.fullName || ""))
  );
}

function buildFallbackStudentProfile(user) {
  return {
    id: user?._id || user?.email || "student-local",
    name: user?.name || "Student",
    email: user?.email || "",
    department: "",
    course: "",
    section: "",
    rollNo: "",
    phone: "",
    attendance: "0%",
    result: "No result yet",
    semester: ""
  };
}

function buildFallbackChatAnswer(question) {
  const normalized = question.toLowerCase();

  if (
    normalized.includes("syllabus") ||
    normalized.includes("subject") ||
    normalized.includes("question paper") ||
    normalized.includes("mca") ||
    normalized.includes("practice question")
  ) {
    return buildStudyFallbackAnswer(question);
  }

  if (normalized.includes("attendance")) {
    return "Open the Attendance tab to review every class entry with date, time, present or absent status, and your current exam-eligibility progress.";
  }

  if (normalized.includes("result") || normalized.includes("marks") || normalized.includes("exam")) {
    return "You can check the Results tab to see all test and exam marks, subjects, dates, and grades published by your teacher.";
  }

  if (normalized.includes("task") || normalized.includes("assignment")) {
    return "The Tasks tab shows your assigned work, due dates, and the teacher linked to each task.";
  }

  if (normalized.includes("query") || normalized.includes("problem")) {
    return "Use the Queries tab to raise issues related to attendance, marks, tasks, or general academic questions.";
  }

  return "I can help with attendance, results, tasks, and student portal guidance. Ask me something specific and I will help.";
}

function buildStudyFallbackAnswer(question) {
  const normalized = question.toLowerCase();
  const subject = detectSubjectFromQuestion(normalized);
  const course = normalized.includes("mca") ? "MCA" : "your course";

  if (normalized.includes("syllabus")) {
    return [
      `Assumed ${course} ${subject} syllabus outline:`,
      "1. Fundamentals and core concepts",
      "2. Important architecture or design topics",
      "3. Practical applications and case-based problems",
      "4. Common exam units and revision areas",
      `Focus especially on definitions, short notes, and long-answer topics from ${subject}.`
    ].join("\n");
  }

  return [
    `Here are sample ${course} ${subject} practice questions:`,
    "1. Define the main concepts and explain them with examples.",
    "2. Differentiate between two important techniques or components from this subject.",
    "3. Write short notes on three core topics from the syllabus.",
    "4. Explain one topic in detail as a 10-mark university answer.",
    "5. Solve or discuss one practical application-based question.",
    `If you want, ask again like: "Give 10 ${subject} MCA mid term questions" and the AI mode will give a fuller set when Gemini is connected.`
  ].join("\n");
}

function detectSubjectFromQuestion(normalizedQuestion) {
  if (normalizedQuestion.includes("dbms") || normalizedQuestion.includes("database")) {
    return "DBMS";
  }

  if (normalizedQuestion.includes("operating system")) {
    return "Operating Systems";
  }

  if (normalizedQuestion.includes("computer network") || normalizedQuestion.includes("network")) {
    return "Computer Networks";
  }

  if (normalizedQuestion.includes("data structure")) {
    return "Data Structures";
  }

  if (normalizedQuestion.includes("java")) {
    return "Java";
  }

  return "subject";
}

function LandingPage({ onOpenLogin }) {
  return (
    <>
      <section className="hero">
        <div className="hero__content">
          <span className="eyebrow">University management system</span>
          <h1>Simple campus management with clean role-based access.</h1>
          <p>
            A modern portal for admin control, teacher workflow, and student self-service
            without an overloaded homepage.
          </p>
          <div className="hero__badges">
            <span className="user-pill">Attendance</span>
            <span className="user-pill">Results</span>
            <span className="user-pill">Timetable</span>
            <span className="user-pill">Queries</span>
          </div>
          <div className="hero__actions">
            <button
              type="button"
              className="solid-button solid-button--large"
              onClick={() => onOpenLogin("student")}
            >
              Student Login
            </button>
            <button
              type="button"
              className="outline-button outline-button--large"
              onClick={() => onOpenLogin("teacher")}
            >
              Teacher Login
            </button>
            <button
              type="button"
              className="outline-button outline-button--large"
              onClick={() => onOpenLogin("super_admin")}
            >
              Admin Login
            </button>
          </div>
        </div>
      </section>

      <main className="content">
        <section className="feature-strip feature-strip--compact">
          {landingHighlights.map((item) => (
            <article key={item.title} className="feature-card">
              <span>{item.kicker}</span>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
            </article>
          ))}
        </section>
      </main>
    </>
  );
}

function LoginPage({ loginForm, setLoginForm, authError, isBusy, onSubmit }) {
  return (
    <main className="content content--narrow">
      <section className="login-shell">
        <div className="login-panel">
          <span className="eyebrow">Login portal</span>
          <h1>Sign in to your dashboard</h1>
          <p>
            Sign in with the role, email, and password created for your account.
          </p>
        </div>

        <form className="form-card" onSubmit={onSubmit}>
          <label>
            Role
            <select
              value={loginForm.role}
              onChange={(event) =>
                setLoginForm((current) => ({
                  ...current,
                  role: event.target.value,
                  email: "",
                  password: ""
                }))
              }
            >
              <option value="super_admin">Super Admin</option>
              <option value="teacher">Teacher</option>
              <option value="student">Student</option>
            </select>
          </label>

          <label>
            Email
            <input
              type="email"
              value={loginForm.email}
              onChange={(event) =>
                setLoginForm((current) => ({
                  ...current,
                  email: event.target.value
                }))
              }
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={loginForm.password}
              onChange={(event) =>
                setLoginForm((current) => ({
                  ...current,
                  password: event.target.value
                }))
              }
            />
          </label>

          {authError ? <p className="form-error">{authError}</p> : null}

          <button type="submit" className="solid-button solid-button--full" disabled={isBusy}>
            {isBusy ? "Please wait..." : "Login"}
          </button>
        </form>
      </section>
    </main>
  );
}

function AdminSignupPage({ isBusy, onSubmit }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const submitForm = async (event) => {
    event.preventDefault();
    await onSubmit(form);
    setForm({
      name: "",
      email: "",
      password: ""
    });
  };

  return (
    <main className="content content--narrow">
      <section className="login-shell">
        <div className="login-panel">
          <span className="eyebrow">Admin signup</span>
          <h1>Create your super admin</h1>
          <p>
            Use this to create your own admin account with your preferred email and password.
          </p>
        </div>

        <form className="form-card" onSubmit={submitForm}>
          <label>
            Full Name
            <input
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(event) =>
                setForm((current) => ({ ...current, password: event.target.value }))
              }
            />
          </label>
          <button type="submit" className="solid-button solid-button--full" disabled={isBusy}>
            {isBusy ? "Creating..." : "Create Admin"}
          </button>
        </form>
      </section>
    </main>
  );
}

function SuperAdminDashboard({
  stats,
  teachers,
  students,
  tasks,
  queries,
  notices,
  pendingRequests,
  onAddTeacher,
  onUpdateTeacher,
  onRemoveTeacher,
  onAddStudent,
  onUpdateStudent,
  onRemoveStudent,
  onApprovePendingStudent,
  onAddNotice
}) {
  const [teacherForm, setTeacherForm] = useState({
    name: "",
    email: "",
    department: "",
    password: ""
  });
  const [studentForm, setStudentForm] = useState({
    name: "",
    email: "",
    department: "",
    course: "",
    section: "A",
    rollNo: "",
    semester: 1,
    phone: "",
    password: "",
    result: ""
  });
  const [activeTab, setActiveTab] = useState("overview");
  const [editingStudentId, setEditingStudentId] = useState("");
  const [editStudentForm, setEditStudentForm] = useState({
    name: "",
    email: "",
    department: "",
    course: "",
    section: "A",
    rollNo: "",
    semester: 1,
    phone: "",
    result: ""
  });
  const [editingTeacherId, setEditingTeacherId] = useState("");
  const [editTeacherForm, setEditTeacherForm] = useState({
    name: "",
    email: "",
    department: "",
    designation: "",
    phone: "",
    qualification: ""
  });
  const [noticeForm, setNoticeForm] = useState({
    title: "",
    message: "",
    audience: "students",
    course: "",
    section: "",
    semester: 0
  });

  const submitTeacher = async (event) => {
    event.preventDefault();
    await onAddTeacher(teacherForm);
    setTeacherForm({ name: "", email: "", department: "", password: "" });
  };

  const submitStudent = async (event) => {
    event.preventDefault();
    await onAddStudent(studentForm);
    setStudentForm({
      name: "",
      email: "",
      department: "",
      course: "",
      section: "A",
      rollNo: "",
      semester: 1,
      phone: "",
      password: "",
      result: ""
    });
  };

  const startEditStudent = (student) => {
    setEditingStudentId(student.id);
    setEditStudentForm({
      name: student.name || "",
      email: student.email || "",
      department: student.department || "",
      course: student.course || "",
      section: student.section || "A",
      rollNo: student.rollNo || "",
      semester: student.semester || 1,
      phone: student.phone || "",
      result: student.result || ""
    });
  };

  const saveEditStudent = async (event) => {
    event.preventDefault();
    await onUpdateStudent(editingStudentId, {
      ...editStudentForm,
      name: editStudentForm.name.trim(),
      email: editStudentForm.email.trim(),
      department: editStudentForm.department.trim(),
      course: editStudentForm.course.trim(),
      section: editStudentForm.section.trim(),
      rollNo: editStudentForm.rollNo.trim(),
      semester: Number(editStudentForm.semester) || 1,
      phone: editStudentForm.phone.trim(),
      result: editStudentForm.result.trim()
    });
    setEditingStudentId("");
  };

  const startEditTeacher = (teacher) => {
    setEditingTeacherId(teacher.id);
    setEditTeacherForm({
      name: teacher.name || "",
      email: teacher.email || "",
      department: teacher.department || "",
      designation: teacher.designation || "",
      phone: teacher.phone || "",
      qualification: teacher.qualification || ""
    });
  };

  const saveEditTeacher = async (event) => {
    event.preventDefault();
    await onUpdateTeacher(editingTeacherId, {
      ...editTeacherForm,
      name: editTeacherForm.name.trim(),
      email: editTeacherForm.email.trim(),
      department: editTeacherForm.department.trim(),
      designation: editTeacherForm.designation.trim(),
      phone: editTeacherForm.phone.trim(),
      qualification: editTeacherForm.qualification.trim()
    });
    setEditingTeacherId("");
  };

  const submitNotice = async (event) => {
    event.preventDefault();
    await onAddNotice(noticeForm);
    setNoticeForm({
      title: "",
      message: "",
      audience: "students",
      course: "",
      section: "",
      semester: 0
    });
  };

  return (
    <DashboardLayout
      roleLabel="Super Admin Dashboard"
      title=""
      activeTab={activeTab}
      onTabChange={setActiveTab}
      tabs={[
        ["overview", "Overview"],
        ["requests", "Approvals"],
        ["teachers", "Teachers"],
        ["students", "Students"],
        ["queries", "Queries"],
        ["notices", "Notices"]
      ]}
    >
      {activeTab === "overview" ? (
        <>
          <section className="stats-row">
            <StatCard label="Teachers" value={stats.totalTeachers} />
            <StatCard label="Students" value={stats.totalStudents} />
            <StatCard label="Tasks" value={stats.totalTasks} />
            <StatCard label="Open Queries" value={stats.openQueries} />
            <StatCard label="Pending Approvals" value={stats.pendingApprovals} />
          </section>

          <section className="dashboard-grid">
            <div className="panel">
              <div className="panel__heading">
                <h2>Add Teacher</h2>
              </div>
              <form className="stack-form" onSubmit={submitTeacher} autoComplete="off">
                <input
                  type="text"
                  name="fake_username"
                  autoComplete="username"
                  style={{ display: "none" }}
                  tabIndex={-1}
                />
                <input
                  type="password"
                  name="fake_password"
                  autoComplete="current-password"
                  style={{ display: "none" }}
                  tabIndex={-1}
                />
                <input
                  placeholder="Teacher name"
                  autoComplete="off"
                  value={teacherForm.name}
                  onChange={(event) =>
                    setTeacherForm((current) => ({ ...current, name: event.target.value }))
                  }
                />
                <input
                  type="email"
                  autoComplete="off"
                  placeholder="Teacher email"
                  value={teacherForm.email}
                  onChange={(event) =>
                    setTeacherForm((current) => ({ ...current, email: event.target.value }))
                  }
                />
                <input
                  autoComplete="off"
                  placeholder="Department"
                  value={teacherForm.department}
                  onChange={(event) =>
                    setTeacherForm((current) => ({
                      ...current,
                      department: event.target.value
                    }))
                  }
                />
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Login password"
                  value={teacherForm.password}
                  onChange={(event) =>
                    setTeacherForm((current) => ({ ...current, password: event.target.value }))
                  }
                />
                <button type="submit" className="solid-button solid-button--full">
                  Add Teacher
                </button>
              </form>
            </div>

            <div className="panel">
              <div className="panel__heading">
                <h2>Add Student</h2>
              </div>
              <form className="stack-form" onSubmit={submitStudent} autoComplete="off">
                <input
                  placeholder="Student name"
                  autoComplete="off"
                  value={studentForm.name}
                  onChange={(event) =>
                    setStudentForm((current) => ({ ...current, name: event.target.value }))
                  }
                />
                <input
                  type="email"
                  autoComplete="off"
                  placeholder="Student email"
                  value={studentForm.email}
                  onChange={(event) =>
                    setStudentForm((current) => ({ ...current, email: event.target.value }))
                  }
                />
                <input
                  autoComplete="off"
                  placeholder="Department"
                  value={studentForm.department}
                  onChange={(event) =>
                    setStudentForm((current) => ({
                      ...current,
                      department: event.target.value
                    }))
                  }
                />
                <input
                  autoComplete="off"
                  placeholder="Course"
                  value={studentForm.course}
                  onChange={(event) =>
                    setStudentForm((current) => ({ ...current, course: event.target.value }))
                  }
                />
                <div className="form-split">
                  <input
                    placeholder="Section"
                    autoComplete="off"
                    value={studentForm.section}
                    onChange={(event) =>
                      setStudentForm((current) => ({ ...current, section: event.target.value }))
                    }
                  />
                  <input
                    placeholder="Roll no"
                    autoComplete="off"
                    value={studentForm.rollNo}
                    onChange={(event) =>
                      setStudentForm((current) => ({ ...current, rollNo: event.target.value }))
                    }
                  />
                </div>
                <div className="form-split">
                  <input
                    type="number"
                    min="1"
                    placeholder="Semester"
                    autoComplete="off"
                    value={studentForm.semester}
                    onChange={(event) =>
                      setStudentForm((current) => ({
                        ...current,
                        semester: Number(event.target.value)
                      }))
                    }
                  />
                  <input
                    placeholder="Phone number"
                    autoComplete="off"
                    value={studentForm.phone}
                    onChange={(event) =>
                      setStudentForm((current) => ({ ...current, phone: event.target.value }))
                    }
                  />
                </div>
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Login password"
                  value={studentForm.password}
                  onChange={(event) =>
                    setStudentForm((current) => ({ ...current, password: event.target.value }))
                  }
                />
                <input
                  placeholder="Result summary"
                  autoComplete="off"
                  value={studentForm.result}
                  onChange={(event) =>
                    setStudentForm((current) => ({ ...current, result: event.target.value }))
                  }
                />
                <button type="submit" className="solid-button solid-button--full">
                  Add Student
                </button>
              </form>
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "requests" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Pending Student Verification</h2>
          </div>
          <div className="list-grid">
            {pendingRequests.map((request) => (
              <article key={request.id} className="info-card">
                <div>
                  <strong>{request.name}</strong>
                  <p>{request.email}</p>
                  <span>
                    {request.course || request.department} - Section {request.section || "A"}
                  </span>
                  <p>
                    Roll No: {request.rollNo || "Pending"} | Phone: {request.phone || "Pending"}
                  </p>
                </div>
                <button
                  type="button"
                  className="solid-button"
                  onClick={() => onApprovePendingStudent(request.id)}
                >
                  Verify
                </button>
              </article>
            ))}
            {pendingRequests.length === 0 ? (
              <article className="info-card">
                <p>No pending student requests.</p>
              </article>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "teachers" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Teachers</h2>
          </div>
          {editingTeacherId ? (
            <form className="stack-form" onSubmit={saveEditTeacher}>
              <input
                placeholder="Teacher name"
                value={editTeacherForm.name}
                onChange={(event) =>
                  setEditTeacherForm((current) => ({ ...current, name: event.target.value }))
                }
              />
              <input
                type="email"
                placeholder="Teacher email"
                value={editTeacherForm.email}
                onChange={(event) =>
                  setEditTeacherForm((current) => ({ ...current, email: event.target.value }))
                }
              />
              <input
                placeholder="Department"
                value={editTeacherForm.department}
                onChange={(event) =>
                  setEditTeacherForm((current) => ({
                    ...current,
                    department: event.target.value
                  }))
                }
              />
              <input
                placeholder="Designation"
                value={editTeacherForm.designation}
                onChange={(event) =>
                  setEditTeacherForm((current) => ({
                    ...current,
                    designation: event.target.value
                  }))
                }
              />
              <input
                placeholder="Phone"
                value={editTeacherForm.phone}
                onChange={(event) =>
                  setEditTeacherForm((current) => ({ ...current, phone: event.target.value }))
                }
              />
              <input
                placeholder="Qualification"
                value={editTeacherForm.qualification}
                onChange={(event) =>
                  setEditTeacherForm((current) => ({
                    ...current,
                    qualification: event.target.value
                  }))
                }
              />
              <div className="attendance-actions">
                <button type="submit" className="solid-button">
                  Save Changes
                </button>
                <button
                  type="button"
                  className="outline-button"
                  onClick={() => setEditingTeacherId("")}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : null}
          <div className="list-grid">
            {teachers.map((teacher) => (
              <article key={teacher.id} className="info-card">
                <div>
                  <strong>{teacher.name}</strong>
                  <p>{teacher.email}</p>
                  <span>{teacher.department}</span>
                </div>
                <div className="attendance-actions">
                  <button
                    type="button"
                    className="solid-button"
                    onClick={() => startEditTeacher(teacher)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="danger-button"
                    onClick={() => onRemoveTeacher(teacher.id)}
                  >
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === "students" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Students</h2>
          </div>
          {editingStudentId ? (
            <form className="stack-form" onSubmit={saveEditStudent}>
              <input
                placeholder="Student name"
                value={editStudentForm.name}
                onChange={(event) =>
                  setEditStudentForm((current) => ({ ...current, name: event.target.value }))
                }
              />
              <input
                type="email"
                placeholder="Student email"
                value={editStudentForm.email}
                onChange={(event) =>
                  setEditStudentForm((current) => ({ ...current, email: event.target.value }))
                }
              />
              <input
                placeholder="Department"
                value={editStudentForm.department}
                onChange={(event) =>
                  setEditStudentForm((current) => ({
                    ...current,
                    department: event.target.value
                  }))
                }
              />
              <input
                placeholder="Course"
                value={editStudentForm.course}
                onChange={(event) =>
                  setEditStudentForm((current) => ({ ...current, course: event.target.value }))
                }
              />
              <div className="form-split">
                <input
                  placeholder="Section"
                  value={editStudentForm.section}
                  onChange={(event) =>
                    setEditStudentForm((current) => ({ ...current, section: event.target.value }))
                  }
                />
                <input
                  placeholder="Roll no"
                  value={editStudentForm.rollNo}
                  onChange={(event) =>
                    setEditStudentForm((current) => ({ ...current, rollNo: event.target.value }))
                  }
                />
              </div>
              <div className="form-split">
                <input
                  type="number"
                  min="1"
                  placeholder="Semester"
                  value={editStudentForm.semester}
                  onChange={(event) =>
                    setEditStudentForm((current) => ({
                      ...current,
                      semester: Number(event.target.value)
                    }))
                  }
                />
                <input
                  placeholder="Phone number"
                  value={editStudentForm.phone}
                  onChange={(event) =>
                    setEditStudentForm((current) => ({ ...current, phone: event.target.value }))
                  }
                />
              </div>
              <input
                placeholder="Result summary"
                value={editStudentForm.result}
                onChange={(event) =>
                  setEditStudentForm((current) => ({ ...current, result: event.target.value }))
                }
              />
              <div className="attendance-actions">
                <button type="submit" className="solid-button">
                  Save Changes
                </button>
                <button
                  type="button"
                  className="outline-button"
                  onClick={() => setEditingStudentId("")}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : null}
          <div className="list-grid">
            {students.map((student) => (
              <article key={student.id} className="info-card info-card--stack">
                <div>
                  <strong>{student.name}</strong>
                  <p>{student.email}</p>
                </div>
                <div className="detail-row">
                  <span>{student.department}</span>
                  <span>{student.course || "Course pending"}</span>
                  <span>Section: {student.section || "A"}</span>
                  <span>Roll: {student.rollNo || "Pending"}</span>
                  <span>Attendance: {student.attendance}</span>
                  <span>Result: {student.result}</span>
                  <span>
                    Tasks: {tasks.filter((task) => task.studentId === student.id).length}
                  </span>
                </div>
                <div className="attendance-actions">
                  <button
                    type="button"
                    className="solid-button"
                    onClick={() => startEditStudent(student)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="danger-button"
                    onClick={() => onRemoveStudent(student.id)}
                  >
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === "queries" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Student Queries</h2>
          </div>
          <div className="list-grid">
            {queries.map((query) => (
              <article key={query.id} className="info-card info-card--stack">
                <strong>{query.studentName}</strong>
                <p>
                  To: {query.targetRole === "teacher" ? query.targetTeacherName || "Teacher" : "Admin"}
                </p>
                <p>{query.message}</p>
                <div className="detail-row">
                  <span>{query.category}</span>
                  <span>{query.status}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === "notices" ? (
        <>
          <section className="panel">
            <div className="panel__heading">
              <h2>Create Notice</h2>
            </div>
            <form className="stack-form" onSubmit={submitNotice}>
              <input
                placeholder="Notice title"
                value={noticeForm.title}
                onChange={(event) =>
                  setNoticeForm((current) => ({ ...current, title: event.target.value }))
                }
              />
              <textarea
                rows="4"
                placeholder="Write the notice message"
                value={noticeForm.message}
                onChange={(event) =>
                  setNoticeForm((current) => ({ ...current, message: event.target.value }))
                }
              />
              <div className="form-split form-split--triple">
                <select
                  value={noticeForm.audience}
                  onChange={(event) =>
                    setNoticeForm((current) => ({ ...current, audience: event.target.value }))
                  }
                >
                  <option value="students">Students</option>
                  <option value="teachers">Teachers</option>
                  <option value="all">All</option>
                </select>
                <input
                  placeholder="Course (optional)"
                  value={noticeForm.course}
                  onChange={(event) =>
                    setNoticeForm((current) => ({ ...current, course: event.target.value }))
                  }
                />
                <input
                  placeholder="Section (optional)"
                  value={noticeForm.section}
                  onChange={(event) =>
                    setNoticeForm((current) => ({ ...current, section: event.target.value }))
                  }
                />
              </div>
              <input
                type="number"
                min="0"
                placeholder="Semester (0 for all)"
                value={noticeForm.semester}
                onChange={(event) =>
                  setNoticeForm((current) => ({ ...current, semester: Number(event.target.value) }))
                }
              />
              <button type="submit" className="solid-button solid-button--full">
                Publish Notice
              </button>
            </form>
          </section>

          <section className="panel">
            <div className="panel__heading">
              <h2>Published Notices</h2>
            </div>
            <div className="list-grid">
              {notices.map((notice) => (
                <article key={notice.id} className="info-card info-card--stack">
                  <div>
                    <strong>{notice.title}</strong>
                    <p>{notice.message}</p>
                  </div>
                  <div className="detail-row">
                    <span>{notice.audience}</span>
                    {notice.course ? <span>{notice.course}</span> : null}
                    {notice.section ? <span>Section {notice.section}</span> : null}
                    {notice.semester ? <span>Semester {notice.semester}</span> : null}
                    <span>{notice.createdByName}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      ) : null}
    </DashboardLayout>
  );
}

function TeacherDashboard({
  teacher,
  students,
  tasks,
  queries,
  notices,
  attendanceRecords,
  results,
  timetables,
  workload,
  onAddStudent,
  onUpdateStudent,
  onAssignTask,
  onAddNotice,
  onAddTimetable,
  onAddResult,
  onMarkAttendance,
  onResolveQuery
}) {
  const [studentForm, setStudentForm] = useState({
    name: "",
    email: "",
    department: "",
    course: "",
    section: "A",
    rollNo: "",
    semester: 1,
    phone: "",
    password: "",
    result: "Pending"
  });
  const [taskForm, setTaskForm] = useState({
    title: "",
    studentId: students[0]?.id || "",
    dueDate: ""
  });
  const [attendanceForm, setAttendanceForm] = useState({
    studentId: students[0]?.id || "",
    className: "",
    sessionDate: new Date().toISOString().slice(0, 10),
    sessionTime: ""
  });
  const [resultForm, setResultForm] = useState({
    studentId: students[0]?.id || "",
    semester: students[0]?.semester || 1,
    assessmentType: "Class Test",
    examName: "",
    subject: "",
    marksObtained: "",
    totalMarks: "",
    examDate: new Date().toISOString().slice(0, 10)
  });
  const [timetableForm, setTimetableForm] = useState({
    course: "B.Tech CSE",
    section: "A",
    subject: "",
    day: "Monday",
    startTime: "09:00",
    endTime: "10:00",
    room: ""
  });
  const [queryReplies, setQueryReplies] = useState({});
  const [activeTab, setActiveTab] = useState("overview");
  const [editingStudentId, setEditingStudentId] = useState("");
  const [editStudentForm, setEditStudentForm] = useState({
    name: "",
    email: "",
    department: "",
    course: "",
    section: "A",
    rollNo: "",
    semester: 1,
    phone: "",
    result: ""
  });
  const [noticeForm, setNoticeForm] = useState({
    title: "",
    message: "",
    audience: "students",
    course: teacher?.department || "",
    section: "",
    semester: 0
  });
  const timetableByDay = groupTimetableByDay(timetables);
  const selectedAttendanceStudent =
    students.find((student) => student.id === attendanceForm.studentId) || students[0];
  const availableAttendanceSlots = buildAttendanceSlotsForStudent(
    selectedAttendanceStudent,
    timetables,
    attendanceForm.sessionDate,
    teacher
  );

  useEffect(() => {
    const fallbackStudentId = selectedAttendanceStudent?.id || students[0]?.id || "";
    const nextSlots = buildAttendanceSlotsForStudent(
      selectedAttendanceStudent || students[0],
      timetables,
      attendanceForm.sessionDate,
      teacher
    );

    setAttendanceForm((current) => {
      const hasCurrentSlot = nextSlots.some(
        (slot) => slot.subject === current.className && slot.startTime === current.sessionTime
      );

      return {
        ...current,
        studentId: current.studentId || fallbackStudentId,
        className: hasCurrentSlot ? current.className : nextSlots[0]?.subject || "",
        sessionTime: hasCurrentSlot ? current.sessionTime : nextSlots[0]?.startTime || ""
      };
    });
  }, [students, timetables, teacher, attendanceForm.sessionDate, selectedAttendanceStudent]);

  const submitStudent = async (event) => {
    event.preventDefault();
    await onAddStudent(studentForm);
    setStudentForm({
      name: "",
      email: "",
      department: "",
      course: "",
      section: "A",
      rollNo: "",
      semester: 1,
      phone: "",
      password: "",
      result: "Pending"
    });
  };

  const submitTask = async (event) => {
    event.preventDefault();
    const student = students.find((item) => item.id === taskForm.studentId);
    await onAssignTask({
      title: taskForm.title,
      studentId: taskForm.studentId,
      studentName: student?.name || "Student",
      teacherName: teacher.name,
      dueDate: taskForm.dueDate
    });
    setTaskForm({
      title: "",
      studentId: students[0]?.id || "",
      dueDate: ""
    });
  };

  const submitResult = async (event) => {
    event.preventDefault();
    await onAddResult(resultForm);
    setResultForm({
      studentId: students[0]?.id || "",
      semester: students[0]?.semester || 1,
      assessmentType: "Class Test",
      examName: "",
      subject: "",
      marksObtained: "",
      totalMarks: "",
      examDate: new Date().toISOString().slice(0, 10)
    });
  };

  const submitTimetable = async (event) => {
    event.preventDefault();
    await onAddTimetable(timetableForm);
    setTimetableForm((current) => ({
      ...current,
      subject: "",
      room: ""
    }));
  };

  const updateAttendanceStudent = (studentId) => {
    const nextStudent = students.find((student) => student.id === studentId);
    const nextSlots = buildAttendanceSlotsForStudent(
      nextStudent,
      timetables,
      attendanceForm.sessionDate,
      teacher
    );

    setAttendanceForm((current) => ({
      ...current,
      studentId,
      className: nextSlots[0]?.subject || "",
      sessionTime: nextSlots[0]?.startTime || ""
    }));
  };

  const updateAttendanceDate = (value) => {
    const nextSlots = buildAttendanceSlotsForStudent(
      selectedAttendanceStudent,
      timetables,
      value,
      teacher
    );

    setAttendanceForm((current) => ({
      ...current,
      sessionDate: value,
      className: nextSlots[0]?.subject || "",
      sessionTime: nextSlots[0]?.startTime || ""
    }));
  };

  const updateAttendanceSlot = (slotValue) => {
    const selectedSlot = availableAttendanceSlots.find(
      (slot) => `${slot.subject}__${slot.startTime}` === slotValue
    );

    setAttendanceForm((current) => ({
      ...current,
      className: selectedSlot?.subject || "",
      sessionTime: selectedSlot?.startTime || ""
    }));
  };

  const sendQueryReply = async (queryId) => {
    await onResolveQuery(queryId, queryReplies[queryId] || "");
    setQueryReplies((current) => ({ ...current, [queryId]: "" }));
  };

  const submitNotice = async (event) => {
    event.preventDefault();
    await onAddNotice(noticeForm);
    setNoticeForm((current) => ({
      ...current,
      title: "",
      message: "",
      section: "",
      semester: 0
    }));
  };

  const startEditStudent = (student) => {
    setEditingStudentId(student.id);
    setEditStudentForm({
      name: student.name || "",
      email: student.email || "",
      department: student.department || "",
      course: student.course || "",
      section: student.section || "A",
      rollNo: student.rollNo || "",
      semester: student.semester || 1,
      phone: student.phone || "",
      result: student.result || ""
    });
  };

  const saveEditStudent = async (event) => {
    event.preventDefault();
    await onUpdateStudent(editingStudentId, {
      ...editStudentForm,
      name: editStudentForm.name.trim(),
      email: editStudentForm.email.trim(),
      department: editStudentForm.department.trim(),
      course: editStudentForm.course.trim(),
      section: editStudentForm.section.trim(),
      rollNo: editStudentForm.rollNo.trim(),
      semester: Number(editStudentForm.semester) || 1,
      phone: editStudentForm.phone.trim(),
      result: editStudentForm.result.trim()
    });
    setEditingStudentId("");
  };

  return (
    <DashboardLayout
      roleLabel="Teacher Dashboard"
      title=""
      activeTab={activeTab}
      onTabChange={setActiveTab}
      tabs={[
        ["overview", "Overview"],
        ["students", "Students"],
        ["profile", "Profile"],
        ["timetable", "Timetable"],
        ["tasks", "Tasks"],
        ["attendance", "Attendance"],
        ["results", "Results"],
        ["queries", "Queries"],
        ["notices", "Notices"]
      ]}
    >
      {activeTab === "overview" ? (
        <>
          <section className="stats-row">
            <StatCard label="Today's Classes" value={workload?.todayClasses?.length || 0} />
            <StatCard label="Pending Queries" value={workload?.pendingQueries || 0} />
            <StatCard label="Unchecked Tasks" value={workload?.uncheckedTasks || 0} />
            <StatCard
              label="Need Attention"
              value={workload?.studentsNeedingAttention?.length || 0}
            />
          </section>

          <section className="dashboard-grid">
            <div className="panel">
              <div className="panel__heading">
                <h2>Today's Classes</h2>
              </div>
              <div className="list-grid">
                {(workload?.todayClasses || []).map((slot) => (
                  <article key={slot.id} className="info-card">
                    <div>
                      <strong>{slot.subject}</strong>
                      <p>
                        {slot.course} - Section {slot.section}
                      </p>
                    </div>
                    <div className="detail-row">
                      <span>{slot.day}</span>
                      <span>{slot.startTime} - {slot.endTime}</span>
                      <span>{slot.room}</span>
                    </div>
                  </article>
                ))}
                {(workload?.todayClasses || []).length === 0 ? (
                  <article className="info-card">
                    <p>No classes scheduled for today.</p>
                  </article>
                ) : null}
              </div>
            </div>

            <div className="panel">
              <div className="panel__heading">
                <h2>Students Needing Attention</h2>
              </div>
              <div className="list-grid">
                {(workload?.studentsNeedingAttention || []).map((student) => (
                  <article key={student.id} className="info-card">
                    <div>
                      <strong>{student.name}</strong>
                      <p>{student.course || student.department}</p>
                      {student.note ? <p>{student.note}</p> : null}
                    </div>
                    <div className="detail-row">
                      <span>{student.attendance}</span>
                      <span>{student.result}</span>
                    </div>
                  </article>
                ))}
                {(workload?.studentsNeedingAttention || []).length === 0 ? (
                  <article className="info-card">
                    <p>No students need urgent attention right now.</p>
                  </article>
                ) : null}
              </div>
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "profile" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Teacher Profile</h2>
          </div>
          <div className="profile-grid">
            <article className="profile-item">
              <span>Name</span>
              <strong>{teacher?.name || "Teacher"}</strong>
            </article>
            <article className="profile-item">
              <span>Email</span>
              <strong>{teacher?.email || "Not added yet"}</strong>
            </article>
            <article className="profile-item">
              <span>Faculty ID</span>
              <strong>{teacher?.facultyId || "Not added yet"}</strong>
            </article>
            <article className="profile-item">
              <span>Department</span>
              <strong>{teacher?.department || "Not added yet"}</strong>
            </article>
            <article className="profile-item">
              <span>Designation</span>
              <strong>{teacher?.designation || "Teacher"}</strong>
            </article>
            <article className="profile-item">
              <span>Phone</span>
              <strong>{teacher?.phone || "Not added yet"}</strong>
            </article>
            <article className="profile-item">
              <span>Qualification</span>
              <strong>{teacher?.qualification || "Not added yet"}</strong>
            </article>
          </div>
        </section>
      ) : null}

      {activeTab === "students" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Add Student</h2>
          </div>
          <form className="stack-form" onSubmit={submitStudent} autoComplete="off">
            <input
              type="text"
              name="fake_username"
              autoComplete="username"
              style={{ display: "none" }}
              tabIndex={-1}
            />
            <input
              type="password"
              name="fake_password"
              autoComplete="current-password"
              style={{ display: "none" }}
              tabIndex={-1}
            />
            <input
              placeholder="Student name"
              autoComplete="off"
              value={studentForm.name}
              onChange={(event) =>
                setStudentForm((current) => ({ ...current, name: event.target.value }))
              }
            />
            <input
              type="email"
              autoComplete="off"
              placeholder="Student email"
              value={studentForm.email}
              onChange={(event) =>
                setStudentForm((current) => ({ ...current, email: event.target.value }))
              }
            />
            <input
              placeholder="Department"
              autoComplete="off"
              value={studentForm.department}
              onChange={(event) =>
                setStudentForm((current) => ({
                  ...current,
                  department: event.target.value
                }))
              }
            />
            <input
              placeholder="Course"
              autoComplete="off"
              value={studentForm.course}
              onChange={(event) =>
                setStudentForm((current) => ({ ...current, course: event.target.value }))
              }
            />
            <div className="form-split">
              <input
                placeholder="Section"
                autoComplete="off"
                value={studentForm.section}
                onChange={(event) =>
                  setStudentForm((current) => ({ ...current, section: event.target.value }))
                }
              />
              <input
                placeholder="Roll no"
                autoComplete="off"
                value={studentForm.rollNo}
                onChange={(event) =>
                  setStudentForm((current) => ({ ...current, rollNo: event.target.value }))
                }
              />
            </div>
            <div className="form-split">
              <input
                type="number"
                min="1"
                placeholder="Semester"
                autoComplete="off"
                value={studentForm.semester}
                onChange={(event) =>
                  setStudentForm((current) => ({
                    ...current,
                    semester: Number(event.target.value)
                  }))
                }
              />
              <input
                placeholder="Phone number"
                autoComplete="off"
                value={studentForm.phone}
                onChange={(event) =>
                  setStudentForm((current) => ({ ...current, phone: event.target.value }))
                }
              />
            </div>
            <input
              type="password"
              autoComplete="new-password"
              placeholder="Login password"
              value={studentForm.password}
              onChange={(event) =>
                setStudentForm((current) => ({ ...current, password: event.target.value }))
              }
            />
            <button type="submit" className="solid-button solid-button--full">
              Add Student
            </button>
          </form>
          {editingStudentId ? (
            <form className="stack-form" onSubmit={saveEditStudent}>
              <h3>Edit Student</h3>
              <input
                placeholder="Student name"
                value={editStudentForm.name}
                onChange={(event) =>
                  setEditStudentForm((current) => ({ ...current, name: event.target.value }))
                }
              />
              <input
                type="email"
                placeholder="Student email"
                value={editStudentForm.email}
                onChange={(event) =>
                  setEditStudentForm((current) => ({ ...current, email: event.target.value }))
                }
              />
              <input
                placeholder="Department"
                value={editStudentForm.department}
                onChange={(event) =>
                  setEditStudentForm((current) => ({
                    ...current,
                    department: event.target.value
                  }))
                }
              />
              <input
                placeholder="Course"
                value={editStudentForm.course}
                onChange={(event) =>
                  setEditStudentForm((current) => ({ ...current, course: event.target.value }))
                }
              />
              <div className="form-split">
                <input
                  placeholder="Section"
                  value={editStudentForm.section}
                  onChange={(event) =>
                    setEditStudentForm((current) => ({ ...current, section: event.target.value }))
                  }
                />
                <input
                  placeholder="Roll no"
                  value={editStudentForm.rollNo}
                  onChange={(event) =>
                    setEditStudentForm((current) => ({ ...current, rollNo: event.target.value }))
                  }
                />
              </div>
              <div className="form-split">
                <input
                  type="number"
                  min="1"
                  placeholder="Semester"
                  value={editStudentForm.semester}
                  onChange={(event) =>
                    setEditStudentForm((current) => ({
                      ...current,
                      semester: Number(event.target.value)
                    }))
                  }
                />
                <input
                  placeholder="Phone number"
                  value={editStudentForm.phone}
                  onChange={(event) =>
                    setEditStudentForm((current) => ({ ...current, phone: event.target.value }))
                  }
                />
              </div>
              <input
                placeholder="Result summary"
                value={editStudentForm.result}
                onChange={(event) =>
                  setEditStudentForm((current) => ({ ...current, result: event.target.value }))
                }
              />
              <div className="attendance-actions">
                <button type="submit" className="solid-button">
                  Save Changes
                </button>
                <button
                  type="button"
                  className="outline-button"
                  onClick={() => setEditingStudentId("")}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : null}
          <div className="list-grid">
            {students.map((student) => (
              <article key={student.id} className="info-card info-card--stack">
                <div>
                  <strong>{student.name}</strong>
                  <p>{student.email}</p>
                </div>
                <div className="detail-row">
                  <span>{student.department}</span>
                  <span>{student.course || "Course pending"}</span>
                  <span>Section: {student.section || "A"}</span>
                  <span>Roll: {student.rollNo || "Pending"}</span>
                  <span>Semester: {student.semester || 1}</span>
                </div>
                <button
                  type="button"
                  className="solid-button"
                  onClick={() => startEditStudent(student)}
                >
                  Edit
                </button>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === "timetable" ? (
        <>
          <section className="panel">
            <div className="panel__heading">
              <h2>Create Section Timetable</h2>
            </div>
            <form className="stack-form" onSubmit={submitTimetable}>
              <div className="form-split">
                <input
                  placeholder="Course"
                  value={timetableForm.course}
                  onChange={(event) =>
                    setTimetableForm((current) => ({ ...current, course: event.target.value }))
                  }
                />
                <input
                  placeholder="Section"
                  value={timetableForm.section}
                  onChange={(event) =>
                    setTimetableForm((current) => ({ ...current, section: event.target.value }))
                  }
                />
              </div>
              <input
                placeholder="Subject"
                value={timetableForm.subject}
                onChange={(event) =>
                  setTimetableForm((current) => ({ ...current, subject: event.target.value }))
                }
              />
              <div className="form-split form-split--triple">
                <select
                  value={timetableForm.day}
                  onChange={(event) =>
                    setTimetableForm((current) => ({ ...current, day: event.target.value }))
                  }
                >
                  {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={timetableForm.startTime}
                  onChange={(event) =>
                    setTimetableForm((current) => ({ ...current, startTime: event.target.value }))
                  }
                />
                <input
                  type="time"
                  value={timetableForm.endTime}
                  onChange={(event) =>
                    setTimetableForm((current) => ({ ...current, endTime: event.target.value }))
                  }
                />
              </div>
              <input
                placeholder="Room / Lab"
                value={timetableForm.room}
                onChange={(event) =>
                  setTimetableForm((current) => ({ ...current, room: event.target.value }))
                }
              />
              <button type="submit" className="solid-button solid-button--full">
                Save Timetable
              </button>
            </form>
          </section>

          <section className="panel">
            <div className="panel__heading">
              <h2>Section Timetables By Day</h2>
            </div>
            <div className="stack-sections">
              {Object.entries(timetableByDay).map(([day, entries]) => (
                <section key={day} className="group-panel">
                  <div className="group-panel__header">
                    <h3>{day}</h3>
                    <span className="user-pill">{entries.length} classes</span>
                  </div>
                  <div className="list-grid">
                    {entries.map((entry) => (
                      <article key={entry.id} className="info-card info-card--stack">
                        <div>
                          <strong>{entry.subject}</strong>
                          <p>
                            {entry.course} - Section {entry.section}
                          </p>
                        </div>
                        <div className="detail-row">
                          <span>
                            {entry.startTime} - {entry.endTime}
                          </span>
                          <span>{entry.room}</span>
                          <span>{entry.teacherName}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "tasks" ? (
        <>
          <section className="panel">
            <div className="panel__heading">
              <h2>Assign Task</h2>
            </div>
            <form className="stack-form" onSubmit={submitTask}>
              <input
                placeholder="Task title"
                value={taskForm.title}
                onChange={(event) =>
                  setTaskForm((current) => ({ ...current, title: event.target.value }))
                }
              />
              <select
                value={taskForm.studentId}
                onChange={(event) =>
                  setTaskForm((current) => ({ ...current, studentId: event.target.value }))
                }
              >
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={taskForm.dueDate}
                onChange={(event) =>
                  setTaskForm((current) => ({ ...current, dueDate: event.target.value }))
                }
              />
              <button type="submit" className="solid-button solid-button--full">
                Assign Task
              </button>
            </form>
          </section>

          <section className="panel">
            <div className="panel__heading">
              <h2>Assigned Tasks</h2>
            </div>
            <div className="list-grid">
              {tasks.map((task) => (
                <article key={task.id} className="info-card">
                  <div>
                    <strong>{task.title}</strong>
                    <p>{task.studentName}</p>
                  </div>
                  <span className="user-pill">Due: {task.dueDate || "TBD"}</span>
                </article>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "attendance" ? (
        <>
          <section className="panel">
            <div className="panel__heading">
              <h2>Mark Attendance</h2>
            </div>
            <div className="attendance-editor">
              <select
                value={attendanceForm.studentId}
                onChange={(event) => updateAttendanceStudent(event.target.value)}
              >
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={attendanceForm.sessionDate}
                onChange={(event) => updateAttendanceDate(event.target.value)}
              />
              <select
                value={`${attendanceForm.className}__${attendanceForm.sessionTime}`}
                onChange={(event) => updateAttendanceSlot(event.target.value)}
                disabled={availableAttendanceSlots.length === 0}
              >
                {availableAttendanceSlots.length === 0 ? (
                  <option value="">
                    No slot on {formatWeekdayLabel(attendanceForm.sessionDate)}
                  </option>
                ) : (
                  availableAttendanceSlots.map((slot) => (
                    <option
                      key={`${slot.id}-${slot.startTime}`}
                      value={`${slot.subject}__${slot.startTime}`}
                    >
                      {slot.subject} ({slot.startTime} - {slot.endTime})
                    </option>
                  ))
                )}
              </select>
            </div>
            <p className="attendance-note">
              Attendance can be marked only for timetable slots assigned to the selected
              student on the chosen day.
            </p>
            <div className="list-grid attendance-list">
              {students.map((student) => (
                <article key={student.id} className="info-card info-card--stack">
                  <div>
                    <strong>{student.name}</strong>
                    <p>
                      {student.course} - Section {student.section}
                    </p>
                  </div>
                    <div className="detail-row">
                      <span>{formatWeekdayLabel(attendanceForm.sessionDate)}</span>
                      <span>
                      {buildAttendanceSlotsForStudent(
                        student,
                        timetables,
                        attendanceForm.sessionDate,
                        teacher
                      ).length} slots
                      </span>
                      <span>Current: {student.attendance}</span>
                    </div>
                  <div className="attendance-actions">
                    <button
                      type="button"
                      className="status-button"
                      disabled={
                        attendanceForm.studentId !== student.id || availableAttendanceSlots.length === 0
                      }
                      onClick={() => onMarkAttendance(student.id, "Present", attendanceForm)}
                    >
                      Present
                    </button>
                    <button
                      type="button"
                      className="status-button status-button--warn"
                      disabled={
                        attendanceForm.studentId !== student.id || availableAttendanceSlots.length === 0
                      }
                      onClick={() => onMarkAttendance(student.id, "Absent", attendanceForm)}
                    >
                      Absent
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel__heading">
              <h2>Recent Attendance Entries</h2>
            </div>
            <div className="list-grid">
              {attendanceRecords.slice(0, 8).map((record) => (
                <article key={record.id} className="info-card">
                  <div>
                    <strong>{record.className}</strong>
                    <p>{record.teacherName}</p>
                  </div>
                  <div className="detail-row">
                    <span>{findStudentName(students, record.studentId)}</span>
                    <span>{formatAttendanceDate(record.date)}</span>
                    <span>{record.time}</span>
                    <span>{record.status}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "queries" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Student Queries</h2>
          </div>
          <div className="list-grid">
              {queries.map((query) => (
                <article key={query.id} className="info-card info-card--stack">
                  <strong>{query.studentName}</strong>
                  <p>
                    To: {query.targetRole === "teacher" ? query.targetTeacherName || "Teacher" : "Admin"}
                  </p>
                  <p>{query.message}</p>
                  {query.reply ? <p className="reply-text">Reply: {query.reply}</p> : null}
                  {query.status === "Open" ? (
                    <textarea
                      rows="3"
                      placeholder="Write reply for the student"
                      value={queryReplies[query.id] || ""}
                      onChange={(event) =>
                        setQueryReplies((current) => ({
                          ...current,
                          [query.id]: event.target.value
                        }))
                      }
                    />
                  ) : null}
                  <div className="attendance-actions">
                    <span className="user-pill">{query.status}</span>
                    {query.status === "Open" ? (
                      <button
                        type="button"
                        className="solid-button"
                        onClick={() => sendQueryReply(query.id)}
                      >
                        Send Reply
                      </button>
                    ) : null}
                  </div>
                </article>
            ))}
            {queries.length === 0 ? (
              <article className="info-card">
                <p>No student queries right now.</p>
              </article>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "notices" ? (
        <>
          <section className="panel">
            <div className="panel__heading">
              <h2>Create Section Notice</h2>
            </div>
            <form className="stack-form" onSubmit={submitNotice}>
              <input
                placeholder="Notice title"
                value={noticeForm.title}
                onChange={(event) =>
                  setNoticeForm((current) => ({ ...current, title: event.target.value }))
                }
              />
              <textarea
                rows="4"
                placeholder="Write notice for your students"
                value={noticeForm.message}
                onChange={(event) =>
                  setNoticeForm((current) => ({ ...current, message: event.target.value }))
                }
              />
              <div className="form-split form-split--triple">
                <input
                  placeholder="Course (optional)"
                  value={noticeForm.course}
                  onChange={(event) =>
                    setNoticeForm((current) => ({ ...current, course: event.target.value }))
                  }
                />
                <input
                  placeholder="Section"
                  value={noticeForm.section}
                  onChange={(event) =>
                    setNoticeForm((current) => ({ ...current, section: event.target.value }))
                  }
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Semester"
                  value={noticeForm.semester}
                  onChange={(event) =>
                    setNoticeForm((current) => ({ ...current, semester: Number(event.target.value) }))
                  }
                />
              </div>
              <button type="submit" className="solid-button solid-button--full">
                Publish Notice
              </button>
            </form>
          </section>

          <section className="panel">
            <div className="panel__heading">
              <h2>Recent Notices</h2>
            </div>
            <div className="list-grid">
              {notices.map((notice) => (
                <article key={notice.id} className="info-card info-card--stack">
                  <div>
                    <strong>{notice.title}</strong>
                    <p>{notice.message}</p>
                  </div>
                  <div className="detail-row">
                    <span>{notice.audience}</span>
                    {notice.section ? <span>Section {notice.section}</span> : null}
                    {notice.semester ? <span>Semester {notice.semester}</span> : null}
                    <span>{notice.createdByName}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "results" ? (
        <>
          <section className="panel">
            <div className="panel__heading">
              <h2>Punch Marks</h2>
            </div>
            <form className="stack-form" onSubmit={submitResult}>
              <div className="form-split">
                <select
                  value={resultForm.studentId}
                  onChange={(event) => {
                    const selectedStudent = students.find((student) => student.id === event.target.value);
                    setResultForm((current) => ({
                      ...current,
                      studentId: event.target.value,
                      semester: selectedStudent?.semester || current.semester
                    }));
                  }}
                >
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  placeholder="Semester"
                  value={resultForm.semester}
                  onChange={(event) =>
                    setResultForm((current) => ({
                      ...current,
                      semester: Number(event.target.value)
                    }))
                  }
                />
              </div>
              <div className="form-split">
                <select
                  value={resultForm.assessmentType}
                  onChange={(event) =>
                    setResultForm((current) => ({
                      ...current,
                      assessmentType: event.target.value,
                      examName: current.examName || event.target.value
                    }))
                  }
                >
                  <option value="Class Test">Class Test</option>
                  <option value="Mid Term">Mid Term</option>
                  <option value="End Term">End Term</option>
                </select>
                <input
                  placeholder="Exam label"
                  value={resultForm.examName}
                  onChange={(event) =>
                    setResultForm((current) => ({ ...current, examName: event.target.value }))
                  }
                />
              </div>
              <input
                placeholder="Subject"
                value={resultForm.subject}
                onChange={(event) =>
                  setResultForm((current) => ({ ...current, subject: event.target.value }))
                }
              />
              <div className="result-editor">
                <input
                  type="number"
                  placeholder="Marks obtained"
                  value={resultForm.marksObtained}
                  onChange={(event) =>
                    setResultForm((current) => ({
                      ...current,
                      marksObtained: event.target.value
                    }))
                  }
                />
                <input
                  type="number"
                  placeholder="Total marks"
                  value={resultForm.totalMarks}
                  onChange={(event) =>
                    setResultForm((current) => ({
                      ...current,
                      totalMarks: event.target.value
                    }))
                  }
                />
                <input
                  type="date"
                  value={resultForm.examDate}
                  onChange={(event) =>
                    setResultForm((current) => ({ ...current, examDate: event.target.value }))
                  }
                />
              </div>
              <button type="submit" className="solid-button solid-button--full">
                Save Result
              </button>
            </form>
          </section>

          <section className="panel">
            <div className="panel__heading">
              <h2>Result Entries</h2>
            </div>
            <div className="list-grid">
              {Object.entries(
                results.reduce((accumulator, result) => {
                  const studentId = result.studentId || "";
                  const studentName = result.studentName || "Student";
                  const studentKey = `${studentId}:${studentName}`;
                  const subjectKey = (result.subject || "Subject").trim().toLowerCase();
                  const subjectLabel = (result.subject || "Subject").trim();

                  if (!accumulator[studentKey]) {
                    const studentMeta = students.find((student) => student.id === studentId);
                    accumulator[studentKey] = {
                      studentId,
                      studentName,
                      course: studentMeta?.course || studentMeta?.department || "",
                      subjects: {}
                    };
                  }

                  if (!accumulator[studentKey].subjects[subjectKey]) {
                    accumulator[studentKey].subjects[subjectKey] = {
                      subject: subjectLabel,
                      semester: result.semester || 1,
                      items: []
                    };
                  }

                  accumulator[studentKey].subjects[subjectKey].items.push(result);
                  accumulator[studentKey].subjects[subjectKey].items.sort(
                    (left, right) =>
                      getAssessmentRank(left.assessmentType) - getAssessmentRank(right.assessmentType)
                  );

                  return accumulator;
                }, {})
              )
                .sort(([, left], [, right]) => left.studentName.localeCompare(right.studentName))
                .map(([studentKey, studentGroup]) => (
                  <article key={studentKey} className="info-card info-card--stack">
                    <div>
                      <strong>{studentGroup.studentName}</strong>
                      <p>{studentGroup.course ? studentGroup.course : "Course not set"}</p>
                    </div>

                    <div className="list-grid">
                      {Object.entries(studentGroup.subjects)
                        .sort(([, left], [, right]) => left.subject.localeCompare(right.subject))
                        .map(([subjectKey, subjectGroup]) => (
                          <article key={subjectKey} className="info-card info-card--stack">
                            <div>
                              <strong>{subjectGroup.subject}</strong>
                              <p>Semester {subjectGroup.semester}</p>
                            </div>
                            <div className="detail-row">
                              {subjectGroup.items.map((item) => (
                                <span key={item.id} className="user-pill">
                                  {item.assessmentType}: {item.marksObtained}/{item.totalMarks}
                                </span>
                              ))}
                              {(() => {
                                const items = subjectGroup.items;
                                const hasClassTest = items.some((item) => item.assessmentType === "Class Test");
                                const hasMidTerm = items.some((item) => item.assessmentType === "Mid Term");
                                const hasEndTerm = items.some((item) => item.assessmentType === "End Term");
                                if (!hasClassTest || !hasMidTerm || !hasEndTerm) return null;

                                const totalObtained = items.reduce(
                                  (sum, item) => sum + Number(item.marksObtained || 0),
                                  0
                                );
                                const totalMarks = items.reduce(
                                  (sum, item) => sum + Number(item.totalMarks || 0),
                                  0
                                );
                                const percentage = totalMarks > 0 ? (totalObtained / totalMarks) * 100 : 0;
                                const label = percentage < 40 ? "Fail" : getGradeFromPercentage(percentage);

                                return (
                                  <span className="user-pill" key="overall-grade">
                                    Overall: {totalObtained}/{totalMarks} ({Math.round(percentage)}%) - {label}
                                  </span>
                                );
                              })()}
                            </div>
                          </article>
                        ))}
                    </div>
                  </article>
                ))}
            </div>
          </section>
        </>
      ) : null}
    </DashboardLayout>
  );
}

function StudentDashboard({
  student,
  teachers,
  tasks,
  queries,
  notices,
  attendanceRecords,
  results,
  timetables,
  chatMessages,
  isChatBusy,
  chatbotStatus,
  performanceInsights,
  riskAlerts,
  attendanceSummary,
  onAskAssistant,
  onAddQuery
}) {
  const [queryForm, setQueryForm] = useState({
    category: "Attendance",
    targetRole: "admin",
    targetTeacherId: "",
    message: ""
  });
  const [chatInput, setChatInput] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const studentTasks = tasks.filter((task) => task.studentId === student.id);
  const studentQueries = queries.filter((query) => query.studentId === student.id);
  const studentAttendance = attendanceRecords.filter((record) => record.studentId === student.id);
  const studentResults = results.filter((result) => result.studentId === student.id);
  const studentTimetable = timetables.filter((entry) => entry.section === student.section);
  const attendanceBySubject = buildAttendanceBySubject(studentAttendance);
  const timetableByDay = groupTimetableByDay(studentTimetable);
  const resultsBySemester = buildResultsBySemester(studentResults);

  const submitQuery = async (event) => {
    event.preventDefault();
    await onAddQuery({
      studentId: student.id,
      studentName: student.name,
      category: queryForm.category,
      targetRole: queryForm.targetRole,
      targetTeacherId: queryForm.targetRole === "teacher" ? queryForm.targetTeacherId : "",
      message: queryForm.message
    });
    setQueryForm({
      category: "Attendance",
      targetRole: "admin",
      targetTeacherId: "",
      message: ""
    });
  };

  const submitChat = async (event) => {
    event.preventDefault();

    if (!chatInput.trim()) {
      return;
    }

    const message = chatInput.trim();
    setChatInput("");
    await onAskAssistant(message);
  };

  return (
    <DashboardLayout
      roleLabel="Student Dashboard"
      title=""
      activeTab={activeTab}
      onTabChange={setActiveTab}
      tabs={[
        ["overview", "Overview"],
        ["profile", "Profile"],
        ["notices", "Notices"],
        ["timetable", "Timetable"],
        ["attendance", "Attendance"],
        ["tasks", "Tasks"],
        ["results", "Results"],
        ["queries", "Queries"],
        ["chatbot", "Chatbot"]
      ]}
    >
      {activeTab === "overview" ? (
        <>
          <section className="stats-row">
            <StatCard label="Attendance" value={`${attendanceSummary.percentage}%`} />
            <StatCard label="Result" value={student.result} />
            <StatCard label="Tasks" value={studentTasks.length} />
            <StatCard label="Queries" value={studentQueries.length} />
          </section>

          <section className="panel">
            <div className="panel__heading">
              <h2>Student Snapshot</h2>
            </div>
            <div className="profile-grid">
              <article className="profile-item">
                <span>Course</span>
                <strong>{student.course || "Not added yet"}</strong>
              </article>
              <article className="profile-item">
                <span>Section</span>
                <strong>{student.section || "Not added yet"}</strong>
              </article>
              <article className="profile-item">
                <span>Roll No</span>
                <strong>{student.rollNo || "Not added yet"}</strong>
              </article>
              <article className="profile-item">
                <span>Phone</span>
                <strong>{student.phone || "Not added yet"}</strong>
              </article>
            </div>
          </section>

          <section className="panel">
            <div className="panel__heading">
              <h2>Smart Alerts</h2>
            </div>
            <div className="list-grid">
              {riskAlerts.map((alert) => (
                <article key={alert} className="info-card">
                  <p>{alert}</p>
                </article>
              ))}
              {riskAlerts.length === 0 ? (
                <article className="info-card">
                  <p>No attendance or academic risk alerts right now.</p>
                </article>
              ) : null}
            </div>
          </section>

          <section className="dashboard-grid">
            <div className="panel">
              <div className="panel__heading">
                <h2>Attendance Overview</h2>
              </div>
              <div className="stats-row stats-row--compact">
                <StatCard label="Total Classes" value={attendanceSummary.totalClasses} />
                <StatCard label="Attended" value={attendanceSummary.attendedClasses} />
                <StatCard label="Absent" value={attendanceSummary.absentClasses} />
                <StatCard
                  label="Classes Needed"
                  value={attendanceSummary.classesNeededForMinimum}
                />
              </div>
              <p className="attendance-note">
                Minimum attendance required for exam eligibility: {attendanceSummary.minimumRequired}%.
                {attendanceSummary.classesNeededForMinimum > 0
                  ? ` Attend ${attendanceSummary.classesNeededForMinimum} more consecutive classes to reach the minimum criteria.`
                  : " You are currently eligible to sit for the exam."}
              </p>
            </div>

            <div className="panel">
              <div className="panel__heading">
                <h2>Performance Insights</h2>
              </div>
              <div className="list-grid">
                <article className="info-card">
                  <div>
                    <strong>Risk Level</strong>
                    <p>{performanceInsights.riskLevel}</p>
                  </div>
                </article>
                <article className="info-card">
                  <div>
                    <strong>Strongest Subject</strong>
                    <p>
                      {performanceInsights.strongestSubject
                        ? `${performanceInsights.strongestSubject.subject} (${performanceInsights.strongestSubject.percentage}%)`
                        : "Not enough result data"}
                    </p>
                  </div>
                </article>
                <article className="info-card">
                  <div>
                    <strong>Weakest Subject</strong>
                    <p>
                      {performanceInsights.weakestSubject
                        ? `${performanceInsights.weakestSubject.subject} (${performanceInsights.weakestSubject.percentage}%)`
                        : "Not enough result data"}
                    </p>
                  </div>
                </article>
                <article className="info-card info-card--stack">
                  <strong>What To Improve This Month</strong>
                  <p>{performanceInsights.monthlyFocus || "Stay consistent across your subjects."}</p>
                </article>
              </div>
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "notices" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Section & Semester Notices</h2>
          </div>
          <div className="list-grid">
            {notices.map((notice) => (
              <article key={notice.id} className="info-card info-card--stack">
                <div>
                  <strong>{notice.title}</strong>
                  <p>{notice.message}</p>
                </div>
                <div className="detail-row">
                  <span>{notice.createdByName}</span>
                  {notice.section ? <span>Section {notice.section}</span> : null}
                  {notice.semester ? <span>Semester {notice.semester}</span> : null}
                  {notice.course ? <span>{notice.course}</span> : null}
                </div>
              </article>
            ))}
            {notices.length === 0 ? (
              <article className="info-card">
                <p>No notices for your section or semester yet.</p>
              </article>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "profile" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Student Information</h2>
          </div>
          <div className="profile-grid">
            <article className="profile-item">
              <span>Full Name</span>
              <strong>{student.name}</strong>
            </article>
            <article className="profile-item">
              <span>Email</span>
              <strong>{student.email}</strong>
            </article>
            <article className="profile-item">
              <span>Department</span>
              <strong>{student.department}</strong>
            </article>
            <article className="profile-item">
              <span>Course</span>
              <strong>{student.course || "Not added yet"}</strong>
            </article>
            <article className="profile-item">
              <span>Section</span>
              <strong>{student.section || "Not added yet"}</strong>
            </article>
            <article className="profile-item">
              <span>Roll No</span>
              <strong>{student.rollNo || "Not added yet"}</strong>
            </article>
            <article className="profile-item">
              <span>Semester</span>
              <strong>{student.semester || "Not added yet"}</strong>
            </article>
            <article className="profile-item">
              <span>Phone Number</span>
              <strong>{student.phone || "Not added yet"}</strong>
            </article>
          </div>
        </section>
      ) : null}

      {activeTab === "timetable" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Your Timetable By Day</h2>
          </div>
          <div className="stack-sections">
            {Object.entries(timetableByDay).map(([day, entries]) => (
              <section key={day} className="group-panel">
                <div className="group-panel__header">
                  <h3>{day}</h3>
                  <span className="user-pill">{entries.length} classes</span>
                </div>
                <div className="list-grid">
                  {entries.map((entry) => (
                    <article key={entry.id} className="info-card info-card--stack">
                      <div>
                        <strong>{entry.subject}</strong>
                        <p>
                          {entry.course} - Section {entry.section}
                        </p>
                      </div>
                      <div className="detail-row">
                        <span>
                          {entry.startTime} - {entry.endTime}
                        </span>
                        <span>{entry.room}</span>
                        <span>{entry.teacherName}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
            {studentTimetable.length === 0 ? (
              <article className="info-card">
                <p>No timetable uploaded for your section yet.</p>
              </article>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "attendance" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Attendance By Subject</h2>
          </div>
          <div className="stack-sections">
            {Object.entries(attendanceBySubject).map(([subject, summary]) => (
              <section key={subject} className="group-panel">
                <div className="group-panel__header">
                  <h3>{subject}</h3>
                  <div className="detail-row">
                    <span>Present: {summary.present}</span>
                    <span>Absent: {summary.absent}</span>
                    <span>{summary.percentage}%</span>
                  </div>
                </div>
                <div className="list-grid">
                  {summary.records.map((record) => (
                    <article key={record.id} className="info-card">
                      <div>
                        <strong>{record.className}</strong>
                        <p>{record.teacherName}</p>
                      </div>
                      <div className="detail-row">
                        <span>{formatAttendanceDate(record.date)}</span>
                        <span>{record.time}</span>
                        <span>{record.status}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
            {studentAttendance.length === 0 ? (
              <article className="info-card">
                <p>No attendance entries yet.</p>
              </article>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "tasks" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Assigned Tasks</h2>
          </div>
          <div className="list-grid">
            {studentTasks.map((task) => (
              <article key={task.id} className="info-card info-card--stack">
                <strong>{task.title}</strong>
                <div className="detail-row">
                  <span>Teacher: {task.teacherName}</span>
                  <span>Due: {task.dueDate || "TBD"}</span>
                  <span>{task.status}</span>
                </div>
              </article>
            ))}
            {studentTasks.length === 0 ? (
              <article className="info-card">
                <p>No tasks assigned yet.</p>
              </article>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "results" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Semester Wise Results</h2>
          </div>
          <div className="stack-sections">
            {Object.entries(resultsBySemester).map(([semester, subjects]) => (
              <section key={semester} className="group-panel">
                <div className="group-panel__header">
                  <h3>Semester {semester}</h3>
                </div>
                <div className="subject-results-grid">
                  {Object.entries(subjects).map(([subject, assessments]) => (
                    <article key={subject} className="subject-result-card">
                      <strong>{subject}</strong>
                      <div className="result-lines">
                        {assessments.map((result) => (
                          <div key={result.id} className="result-line">
                            <span>{result.assessmentType}</span>
                            <span>
                              {result.marksObtained}/{result.totalMarks}
                            </span>
                            <span>{formatResultDate(result.examDate)}</span>
                          </div>
                        ))}
                        {(() => {
                          const hasClassTest = assessments.some((item) => item.assessmentType === "Class Test");
                          const hasMidTerm = assessments.some((item) => item.assessmentType === "Mid Term");
                          const hasEndTerm = assessments.some((item) => item.assessmentType === "End Term");
                          if (!hasClassTest || !hasMidTerm || !hasEndTerm) return null;

                          const totalObtained = assessments.reduce(
                            (sum, item) => sum + Number(item.marksObtained || 0),
                            0
                          );
                          const totalMarks = assessments.reduce(
                            (sum, item) => sum + Number(item.totalMarks || 0),
                            0
                          );
                          const percentage = totalMarks > 0 ? (totalObtained / totalMarks) * 100 : 0;
                          const label = percentage < 40 ? "Fail" : getGradeFromPercentage(percentage);

                          return (
                            <div className="result-line" key="overall-grade">
                              <span>Overall</span>
                              <span>
                                {totalObtained}/{totalMarks}
                              </span>
                              <span>{label}</span>
                              <span>{Math.round(percentage)}%</span>
                            </div>
                          );
                        })()}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
            {studentResults.length === 0 ? (
              <article className="info-card">
                <p>No results published yet.</p>
              </article>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "queries" ? (
        <>
          <section className="panel">
            <div className="panel__heading">
              <h2>Raise Query</h2>
            </div>
            <form className="stack-form" onSubmit={submitQuery}>
              <select
                value={queryForm.category}
                onChange={(event) =>
                  setQueryForm((current) => ({
                    ...current,
                    category: event.target.value
                  }))
                }
              >
                <option value="Attendance">Attendance</option>
                <option value="Result">Result</option>
                <option value="Task">Task</option>
                <option value="General">General</option>
              </select>
              <select
                value={queryForm.targetRole}
                onChange={(event) =>
                  setQueryForm((current) => ({
                    ...current,
                    targetRole: event.target.value,
                    targetTeacherId: event.target.value === "teacher" ? current.targetTeacherId : ""
                  }))
                }
              >
                <option value="admin">Send To Admin</option>
                <option value="teacher">Send To Teacher</option>
              </select>
              {queryForm.targetRole === "teacher" ? (
                <select
                  value={queryForm.targetTeacherId}
                  onChange={(event) =>
                    setQueryForm((current) => ({
                      ...current,
                      targetTeacherId: event.target.value
                    }))
                  }
                >
                  <option value="">Select teacher</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.name}
                    </option>
                  ))}
                </select>
              ) : null}
              <textarea
                rows="5"
                placeholder="Write your query"
                value={queryForm.message}
                onChange={(event) =>
                  setQueryForm((current) => ({
                    ...current,
                    message: event.target.value
                  }))
                }
              />
              <button type="submit" className="solid-button solid-button--full">
                Submit Query
              </button>
            </form>
          </section>

          <section className="panel">
            <div className="panel__heading">
              <h2>Your Query History</h2>
            </div>
            <div className="list-grid">
              {studentQueries.map((query) => (
                <article key={query.id} className="info-card">
                  <div>
                    <strong>{query.category}</strong>
                    <p>
                      To: {query.targetRole === "teacher" ? query.targetTeacherName || "Teacher" : "Admin"}
                    </p>
                    <p>{query.message}</p>
                    {query.reply ? <p className="reply-text">Teacher Reply: {query.reply}</p> : null}
                  </div>
                  <span className="user-pill">{query.status}</span>
                </article>
              ))}
              {studentQueries.length === 0 ? (
                <article className="info-card">
                  <p>No queries raised yet.</p>
                </article>
              ) : null}
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "chatbot" ? (
        <section className="panel">
          <div className="panel__heading">
            <h2>Student Chatbot</h2>
          </div>
          <div className="detail-row">
            <span>{chatbotStatus}</span>
          </div>
          <p className="chatbot-note">
            Ask things like: "Give MCA DBMS practice questions", "Explain Operating Systems syllabus", or "Create mid term questions for computer networks".
          </p>
          <div className="chatbot-shell">
            <div className="chatbot-messages">
              {chatMessages.map((message) => (
                <article
                  key={message.id}
                  className={
                    message.role === "assistant"
                      ? "chat-bubble chat-bubble--assistant"
                      : "chat-bubble chat-bubble--user"
                  }
                >
                  <strong>{message.role === "assistant" ? "Assistant" : "You"}</strong>
                  <p>{message.text}</p>
                </article>
              ))}
            </div>

            <form className="chatbot-form" onSubmit={submitChat}>
              <textarea
                rows="4"
                placeholder="Ask about attendance, results, syllabus, MCA subjects, or practice questions"
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
              />
              <button type="submit" className="solid-button" disabled={isChatBusy}>
                {isChatBusy ? "Thinking..." : "Ask Chatbot"}
              </button>
            </form>
          </div>
        </section>
      ) : null}
    </DashboardLayout>
  );
}

function DashboardLayout({ roleLabel, title, tabs, activeTab, onTabChange, children }) {
  return (
    <main className="dashboard-shell dashboard-shell--with-sidebar">
      <aside className="dashboard-sidebar">
        <span className="eyebrow">{roleLabel}</span>
        {title ? <h2>{title}</h2> : null}
        <nav className="sidebar-nav">
          {tabs.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={value === activeTab ? "sidebar-link sidebar-link--active" : "sidebar-link"}
              onClick={() => onTabChange(value)}
            >
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <section className="dashboard-main">
        <section className="dashboard-header">
          <div>
            <span className="eyebrow">{roleLabel}</span>
            {title ? <h1>{title}</h1> : null}
          </div>
        </section>
        {children}
      </section>
    </main>
  );
}

function findStudentName(students, studentId) {
  return students.find((student) => student.id === studentId)?.name || "Student";
}

function formatAttendanceDate(value) {
  const date = new Date(value);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatResultDate(value) {
  const date = new Date(value);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatWeekdayLabel(value) {
  return new Date(value).toLocaleDateString("en-US", { weekday: "long" });
}

function groupTimetableByDay(entries) {
  const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const grouped = entries.reduce((accumulator, entry) => {
    if (!accumulator[entry.day]) {
      accumulator[entry.day] = [];
    }
    accumulator[entry.day].push(entry);
    return accumulator;
  }, {});

  return dayOrder.reduce((accumulator, day) => {
    if (grouped[day]?.length) {
      accumulator[day] = [...grouped[day]].sort((left, right) =>
        left.startTime.localeCompare(right.startTime)
      );
    }
    return accumulator;
  }, {});
}

function buildAttendanceSlotsForStudent(student, timetables, sessionDate, teacher) {
  if (!student || !sessionDate) {
    return [];
  }

  const weekday = formatWeekdayLabel(sessionDate);

  return timetables
    .filter(
      (slot) =>
        slot.section === student.section &&
        (
          !teacher ||
          !slot.teacherId ||
          slot.teacherId === teacher.id ||
          slot.teacherName === teacher.name
        ) &&
        slot.day === weekday
    )
    .sort((left, right) => left.startTime.localeCompare(right.startTime));
}

function buildAttendanceBySubject(records) {
  return records.reduce((accumulator, record) => {
    const subject = record.className;
    if (!accumulator[subject]) {
      accumulator[subject] = {
        present: 0,
        absent: 0,
        percentage: 0,
        records: []
      };
    }

    accumulator[subject].records.push(record);
    if (record.status === "Present") {
      accumulator[subject].present += 1;
    } else {
      accumulator[subject].absent += 1;
    }

    const total = accumulator[subject].present + accumulator[subject].absent;
    accumulator[subject].percentage =
      total === 0 ? 0 : Math.round((accumulator[subject].present / total) * 100);

    return accumulator;
  }, {});
}

function buildResultsBySemester(results) {
  return results.reduce((accumulator, result) => {
    const semesterKey = String(result.semester || 1);
    if (!accumulator[semesterKey]) {
      accumulator[semesterKey] = {};
    }
    if (!accumulator[semesterKey][result.subject]) {
      accumulator[semesterKey][result.subject] = [];
    }
    accumulator[semesterKey][result.subject].push(result);
    accumulator[semesterKey][result.subject].sort((left, right) =>
      getAssessmentRank(left.assessmentType) - getAssessmentRank(right.assessmentType)
    );
    return accumulator;
  }, {});
}

function getAssessmentRank(type) {
  if (type === "Class Test") {
    return 1;
  }

  if (type === "Mid Term") {
    return 2;
  }

  return 3;
}

function getGradeFromPercentage(percentage) {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B+";
  if (percentage >= 60) return "B";
  if (percentage >= 50) return "C";
  return "F";
}

function StatCard({ label, value }) {
  return (
    <article className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

export default App;
