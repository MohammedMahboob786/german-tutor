import api from "./client";

export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login:    (data) => api.post("/auth/login", data),
  me:       ()     => api.get("/auth/me"),
};

export const lessonAPI = {
  generate: (data)       => api.post("/lesson/generate", data),
  history:  (limit = 10) => api.get(`/lesson/history?limit=${limit}`),
  getById:  (id)         => api.get(`/lesson/${id}`),
};

export const quizAPI = {
  generate: (data) => api.post("/quiz/generate", data),
  evaluate: (data) => api.post("/quiz/evaluate", data),
};

export const progressAPI = {
  dashboard: () => api.get("/progress/dashboard"),
  topics:    () => api.get("/progress/topics"),
};
