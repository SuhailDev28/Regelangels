import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login.jsx";

import AdminDashboard from "./pages/Admin/Dashboard.jsx";
import AdminSetup from "./pages/Admin/Setup.jsx";
import AdminParticipants from "./pages/Admin/Participants.jsx";
import AdminJudges from "./pages/Admin/Judges.jsx";
import AdminAssignments from "./pages/Admin/Assignments.jsx";
import AdminLeaderboard from "./pages/Admin/Leaderboard.jsx";
import AdminAwards from "./pages/Admin/Awards.jsx";

import JudgeDashboard from "./pages/Judge/Dashboard.jsx";
import ParticipantDashboard from "./pages/Participant/Dashboard.jsx";

import { clearToken, getToken, getUser, setUser, clearUser } from "./lib/auth.js";

export default function App() {
  const [user, setUserState] = useState(() => getUser());

  useEffect(() => {
    const u = getUser();
    if (u) setUserState(u);
  }, []);

  function onLoggedIn(u) {
    setUser(u);
    setUserState(u);
  }

  function onLogout() {
    clearToken();
    clearUser();
    setUserState(null);
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            getToken() && user ? (
              <Navigate to={`/${user.role.toLowerCase()}`} replace />
            ) : (
              <Login onLoggedIn={onLoggedIn} />
            )
          }
        />

        {/* ADMIN ROUTES */}
        <Route path="/admin" element={guard(user, "ADMIN", <AdminDashboard onLogout={onLogout} />)} />
        <Route path="/admin/setup" element={guard(user, "ADMIN", <AdminSetup onLogout={onLogout} />)} />
        <Route path="/admin/participants" element={guard(user, "ADMIN", <AdminParticipants onLogout={onLogout} />)} />
        <Route path="/admin/judges" element={guard(user, "ADMIN", <AdminJudges onLogout={onLogout} />)} />
        <Route path="/admin/assignments" element={guard(user, "ADMIN", <AdminAssignments onLogout={onLogout} />)} />
        <Route path="/admin/leaderboard" element={guard(user, "ADMIN", <AdminLeaderboard onLogout={onLogout} />)} />
        <Route path="/admin/awards" element={guard(user, "ADMIN", <AdminAwards onLogout={onLogout} />)} />

        {/* JUDGE */}
        <Route path="/judge" element={guard(user, "JUDGE", <JudgeDashboard onLogout={onLogout} />)} />

        {/* PARTICIPANT */}
        <Route path="/participant" element={guard(user, "PARTICIPANT", <ParticipantDashboard onLogout={onLogout} />)} />

        {/* ROOT */}
        <Route
          path="/"
          element={
            getToken() && user ? (
              <Navigate to={`/${user.role.toLowerCase()}`} replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* 404 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function guard(user, role, element) {
  if (!getToken()) return <Navigate to="/login" replace />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to="/" replace />;
  return element;
}
