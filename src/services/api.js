import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
const TOKEN_STORAGE_KEY = 'careercopilot_access_token';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
});

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthRoute = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthRoute) {
      setStoredToken(null);
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }
    return Promise.reject(error);
  }
);

export async function registerUser({ fullName, email, password }) {
  const { data } = await api.post('/auth/register', {
    full_name: fullName,
    email,
    password,
  });
  return data;
}

export async function loginUser({ email, password }) {
  const { data } = await api.post('/auth/login', {
    email,
    password,
  });
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function analyzeResume({ file, targetRole }) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('target_role', targetRole);

  const { data } = await api.post('/resume/analyze', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function fetchScanHistory() {
  const { data } = await api.get('/resume/history');
  return data;
}

export async function fetchScanDetail(scanId) {
  const { data } = await api.get(`/resume/history/${scanId}`);
  return data;
}

export async function deleteScan(scanId) {
  const { data } = await api.delete(`/resume/history/${scanId}`);
  return data;
}

export async function exportDossierPdf(scanId) {
  const response = await api.get(`/resume/history/${scanId}/export`, {
    responseType: 'blob',
  });
  return response;
}

export async function fetchAptitudeQuestions(role) {
  const { data } = await api.get('/assessment/aptitude-questions', {
    params: { role },
  });
  return data;
}

export async function submitAptitudeAssessment(payload) {
  const { data } = await api.post('/assessment/aptitude-submit', payload);
  return data;
}

export async function fetchAptitudeHistory() {
  const { data } = await api.get('/assessment/aptitude-history');
  return data;
}

export async function generateInterviewQuestions({ role, scanId = null, resumeText = null }) {
  const { data } = await api.post('/assessment/interview-questions', {
    role,
    scan_id: scanId,
    resume_text: resumeText,
  });
  return data;
}

export async function evaluateInterviewAnswer(payload) {
  const { data } = await api.post('/assessment/evaluate-answer', payload);
  return data;
}

export async function fetchInterviewHistory() {
  const { data } = await api.get('/assessment/interview-history');
  return data;
}

export async function fetchCareerGuidance({ role, scanId = null }) {
  const { data } = await api.post('/copilot/guidance', {
    role,
    scan_id: scanId,
  });
  return data;
}

export async function fetchSkillProgress(role) {
  const { data } = await api.get('/copilot/skills', {
    params: { role },
  });
  return data;
}

export async function updateSkillProgress(skillId, status) {
  const { data } = await api.put(`/copilot/skills/${skillId}`, { status });
  return data;
}

export async function sendCopilotMessage({ role, message, scanId = null }) {
  const { data } = await api.post('/copilot/chat', {
    role,
    message,
    scan_id: scanId,
  });
  return data;
}

export async function fetchCopilotHistory() {
  const { data } = await api.get('/copilot/history');
  return data;
}

export async function clearCopilotHistory() {
  const { data } = await api.delete('/copilot/history');
  return data;
}

export async function fetchTopicStudyGuide({
  topic,
  category = 'skill',
  role,
  context = null,
  scanId = null,
}) {
  const { data } = await api.post('/copilot/learn-resource', {
    topic,
    category,
    role,
    context,
    scan_id: scanId,
  });
  return data;
}

export default api;
