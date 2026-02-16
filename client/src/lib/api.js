import { getToken } from "./auth.js";

const base = import.meta.env.VITE_API_BASE;

async function request(path, { method = "GET", body } = {}) {
  const token = getToken();
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : await res.text();

  if (!res.ok) throw new Error(data?.message || "Request failed");
  return data;
}

export const api = {
  login: (email, password) => request("/auth/login", { method: "POST", body: { email, password } }),

  // admin groups
  groups: () => request("/admin/groups"),
  createGroup: (payload) => request("/admin/groups", { method: "POST", body: payload }),
  updateGroup: (id, payload) => request(`/admin/groups/${id}`, { method: "PUT", body: payload }),
  deleteGroup: (id) => request(`/admin/groups/${id}`, { method: "DELETE" }),

  // admin activities
  activities: () => request("/admin/activities"),
  createActivity: (payload) => request("/admin/activities", { method: "POST", body: payload }),
  updateActivity: (id, payload) => request(`/admin/activities/${id}`, { method: "PUT", body: payload }),
  deleteActivity: (id) => request(`/admin/activities/${id}`, { method: "DELETE" }),

  // users
  createUser: (payload) => request("/admin/users", { method: "POST", body: payload }),
  updateUser: (id, payload) => request(`/admin/users/${id}`, { method: "PUT", body: payload }),
  deactivateUser: (id) => request(`/admin/users/${id}`, { method: "DELETE" }),
  judges: () => request("/admin/judges"),

  // participants
  participants: () => request("/admin/participants"),
  createParticipantProfile: (payload) => request("/admin/participants", { method: "POST", body: payload }),
  updateParticipantProfile: (id, payload) => request(`/admin/participants/${id}`, { method: "PUT", body: payload }),
  deleteParticipantProfile: (id) => request(`/admin/participants/${id}`, { method: "DELETE" }),
  deleteParticipantFull: (id) => request(`/admin/participants/${id}/full`, { method: "DELETE" }),

  // assignments
  judgeAssignments: () => request("/admin/judge-assignments"),
  assignJudge: (payload) => request("/admin/judge-assignments", { method: "POST", body: payload }),
  deleteAssignment: (id) => request(`/admin/judge-assignments/${id}`, { method: "DELETE" }),


  // totals
  totalsByGroup: (groupId) => request(`/admin/totals/group/${groupId}`),

  // awards
  issueAward: (payload) => request("/admin/awards", { method: "POST", body: payload }),

  // judge
  myAssignments: () => request("/judge/me/assignments"),
  judgeParticipants: () => request("/judge/participants"),
  upsertScore: (payload) => request("/judge/score", { method: "POST", body: payload }),

  // participant
  meParticipant: () => request("/participant/me")
};
