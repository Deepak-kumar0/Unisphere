import axios from "axios";

export const api = axios.create({
  baseURL: "http://localhost:5000/api"
});

export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
    return;
  }

  delete api.defaults.headers.common.Authorization;
};

export const loginRequest = (payload) => api.post("/auth/login", payload);
export const bootstrapDemoRequest = () => api.post("/auth/bootstrap-demo");
export const createAdminSignupRequest = (payload) => api.post("/auth/admin-signup", payload);

export const fetchDashboardByRole = (role) => {
  if (role === "super_admin") {
    return api.get("/admin/dashboard");
  }

  if (role === "teacher") {
    return api.get("/teacher/dashboard");
  }

  return api.get("/student/dashboard");
};

export const createTeacherRequest = (payload) => api.post("/admin/teachers", payload);
export const updateTeacherRequest = (id, payload) => api.patch(`/admin/teachers/${id}`, payload);
export const deleteTeacherRequest = (id) => api.delete(`/admin/teachers/${id}`);
export const createStudentByAdminRequest = (payload) =>
  api.post("/admin/students", payload);
export const updateStudentByAdminRequest = (id, payload) =>
  api.patch(`/admin/students/${id}`, payload);
export const deleteStudentRequest = (id) => api.delete(`/admin/students/${id}`);
export const approveStudentRequest = (requestId) =>
  api.patch(`/admin/student-requests/${requestId}/approve`);
export const createStudentByTeacherRequest = (payload) =>
  api.post("/teacher/students", payload);
export const updateStudentByTeacherRequest = (id, payload) =>
  api.patch(`/teacher/students/${id}`, payload);
export const createTaskRequest = (payload) => api.post("/teacher/tasks", payload);
export const createAdminNoticeRequest = (payload) => api.post("/admin/notices", payload);
export const createTeacherNoticeRequest = (payload) => api.post("/teacher/notices", payload);
export const createTimetableRequest = (payload) => api.post("/teacher/timetable", payload);
export const createResultRequest = (payload) => api.post("/teacher/results", payload);
export const markAttendanceRequest = (studentId, payload) =>
  api.patch(`/teacher/attendance/${studentId}`, payload);
export const resolveQueryRequest = (queryId, payload) =>
  api.patch(`/teacher/queries/${queryId}/resolve`, payload);
export const createStudentQueryRequest = (payload) =>
  api.post("/student/queries", payload);
export const createStudentChatRequest = (payload) =>
  api.post("/student/chatbot", payload);
