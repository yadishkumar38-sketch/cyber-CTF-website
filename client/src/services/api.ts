// Dynamic API base URL: respects environment override, dev fallback, or same-origin /api in production
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include' // Sends & receives HTTP-only cookies
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.message || `Request failed with status ${response.status}`;
    throw new Error(errorMsg);
  }

  return data as T;
}

export const api = {
  // Auth
  register: (body: any) => request<any>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: any) => request<any>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request<any>('/auth/logout', { method: 'POST' }),
  getMe: () => request<any>('/auth/me'),
  updateProfile: (body: any) => request<any>('/auth/profile', { method: 'PATCH', body: JSON.stringify(body) }),
  devVerifyEmail: () => request<any>('/auth/verify-email', { method: 'POST' }),
  forgotPassword: (email: string) => request<any>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (body: any) => request<any>('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) }),

  // Challenges
  getChallenges: (params?: { category?: string; difficulty?: string; status?: string; search?: string; competitionId?: string }) => {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v && v !== 'ALL') searchParams.append(k, v);
      });
    }
    const query = searchParams.toString() ? `?${searchParams.toString()}` : '';
    return request<any>(`/challenges${query}`);
  },
  getChallengeDetails: (idOrSlug: string) => request<any>(`/challenges/${idOrSlug}`),
  submitFlag: (challengeId: string, flag: string) => 
    request<any>('/challenges/submit', { method: 'POST', body: JSON.stringify({ challengeId, flag }) }),
  unlockHint: (hintId: string) =>
    request<any>('/challenges/unlock-hint', { method: 'POST', body: JSON.stringify({ hintId }) }),

  // Competitions
  getCompetitions: () => request<any>('/competitions'),
  getCompetitionDetails: (idOrSlug: string) => request<any>(`/competitions/${idOrSlug}`),
  registerForCompetition: (idOrSlug: string) => request<any>(`/competitions/${idOrSlug}/register`, { method: 'POST' }),
  getCompetitionScoreboard: (idOrSlug: string, search?: string) =>
    request<any>(`/competitions/${idOrSlug}/scoreboard${search ? `?search=${encodeURIComponent(search)}` : ''}`),

  // Leaderboard
  getLeaderboard: (params?: { search?: string; page?: number; limit?: number; competitionId?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.append('search', params.search);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.competitionId && params.competitionId !== 'GLOBAL') searchParams.append('competitionId', params.competitionId);
    const query = searchParams.toString() ? `?${searchParams.toString()}` : '';
    return request<any>(`/leaderboard${query}`);
  },
  getScoreProgression: (competitionId?: string) => {
    const query = competitionId && competitionId !== 'GLOBAL' ? `?competitionId=${encodeURIComponent(competitionId)}` : '';
    return request<any>(`/leaderboard/progression${query}`);
  },

  // Users & Dashboard
  getDashboard: () => request<any>('/users/dashboard'),
  getUserProfile: (username: string) => request<any>(`/users/profile/${username}`),

  // Platform & Landing Stats
  getLandingStats: () => request<any>('/stats/landing'),
  getPlatformConfig: () => request<any>('/stats/settings'),

  // Complete Admin Suite
  admin: {
    getOverview: () => request<any>('/admin/overview'),
    getChallenges: () => request<any>('/admin/challenges'),
    createChallenge: (body: any) => request<any>('/admin/challenges', { method: 'POST', body: JSON.stringify(body) }),
    updateChallenge: (id: string, body: any) => request<any>(`/admin/challenges/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    togglePublishChallenge: (id: string, isPublished: boolean) => request<any>(`/admin/challenges/${id}/publish`, { method: 'PATCH', body: JSON.stringify({ isPublished }) }),
    deleteChallenge: (id: string) => request<any>(`/admin/challenges/${id}`, { method: 'DELETE' }),
    uploadAttachment: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return request<any>('/admin/upload', { method: 'POST', body: formData });
    },
    getSubmissions: (limit: number = 100) => request<any>(`/admin/submissions?limit=${limit}`),
    getUsers: () => request<any>('/admin/users'),
    updateUserRole: (id: string, role: string) => request<any>(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
    updateUserStatus: (id: string, isActive: boolean) => request<any>(`/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ isActive }) }),
    deleteUser: (id: string) => request<any>(`/admin/users/${id}`, { method: 'DELETE' }),
    resetUserPassword: (id: string, newPassword: string) => request<any>(`/admin/users/${id}/reset-password`, { method: 'POST', body: JSON.stringify({ newPassword }) }),
    getCompetitions: () => request<any>('/admin/competitions'),
    createCompetition: (body: any) => request<any>('/admin/competitions', { method: 'POST', body: JSON.stringify(body) }),
    updateCompetition: (id: string, body: any) => request<any>(`/admin/competitions/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    startCompetition: (id: string) => request<any>(`/admin/competitions/${id}/start`, { method: 'POST' }),
    endCompetition: (id: string) => request<any>(`/admin/competitions/${id}/end`, { method: 'POST' }),
    archiveCompetition: (id: string) => request<any>(`/admin/competitions/${id}/archive`, { method: 'POST' }),
    restoreCompetition: (id: string) => request<any>(`/admin/competitions/${id}/restore`, { method: 'POST' }),
    updateCompetitionLeaderboardSettings: (id: string, body: any) => request<any>(`/admin/competitions/${id}/leaderboard-settings`, { method: 'PATCH', body: JSON.stringify(body) }),
    resetCompetitionLeaderboard: (id: string) => request<any>(`/admin/competitions/${id}/reset-leaderboard`, { method: 'POST' }),
    getCompetitionHistoricalRecords: (id: string) => request<any>(`/admin/competitions/${id}/historical-records`),
    deleteCompetition: (id: string) => request<any>(`/admin/competitions/${id}`, { method: 'DELETE' }),
    getAnnouncements: () => request<any>('/admin/announcements'),
    createAnnouncement: (body: any) => request<any>('/admin/announcements', { method: 'POST', body: JSON.stringify(body) }),
    deleteAnnouncement: (id: string) => request<any>(`/admin/announcements/${id}`, { method: 'DELETE' }),
    getSettings: () => request<any>('/admin/settings'),
    updateSettings: (body: any) => request<any>('/admin/settings', { method: 'PUT', body: JSON.stringify(body) }),
  }
};
