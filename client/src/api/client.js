const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status}).`);
    err.status = res.status;
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  me: () => request("/api/auth/me"),
  register: (payload) =>
    request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () => request("/api/auth/logout", { method: "POST" }),

  // Organizations & Services
  listOrganizations: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "All") {
        q.set(k, String(v));
      }
    });
    const qs = q.toString();
    return request(`/api/organizations${qs ? `?${qs}` : ""}`);
  },
  listOrganizationServices: (orgId, params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
    });
    const qs = q.toString();
    return request(`/api/organizations/${orgId}/services${qs ? `?${qs}` : ""}`);
  },
  createOrganization: (payload) =>
    request("/api/organizations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateOrganization: (id, payload) =>
    request(`/api/organizations/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteOrganization: (id) =>
    request(`/api/organizations/${id}`, { method: "DELETE" }),

  createService: (payload) =>
    request("/api/services", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateService: (id, payload) =>
    request(`/api/services/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteService: (id) =>
    request(`/api/services/${id}`, { method: "DELETE" }),

  // Customer Tokens
  getMyTokens: () => request("/api/tokens/my"),
  generateToken: (payload) =>
    request("/api/tokens", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  cancelToken: (id) =>
    request(`/api/tokens/${id}/cancel`, { method: "PATCH" }),

  // Staff / Admin Queue & Stats
  getQueue: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "All") {
        q.set(k, String(v));
      }
    });
    const qs = q.toString();
    return request(`/api/staff/queue${qs ? `?${qs}` : ""}`);
  },
  callNextToken: (payload) =>
    request("/api/staff/queue/call-next", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateTokenStatus: (id, status) =>
    request(`/api/staff/tokens/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  getDailyStats: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "All") {
        q.set(k, String(v));
      }
    });
    const qs = q.toString();
    return request(`/api/staff/stats${qs ? `?${qs}` : ""}`);
  },
};
