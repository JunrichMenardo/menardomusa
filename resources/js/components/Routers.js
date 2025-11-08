import React from "react";
import ReactDOM from "react-dom";
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate, useNavigate } from "react-router-dom";
import Navbar from "./Navbar";
import Dashboard from "./Dashboard";
import FacultyProfiles from "./FacultyProfiles";
import StudentProfiles from "./StudentProfiles";
import Reports from "./Reports";
import SystemSettings from "./SystemSettings";
import MyProfile from "./MyProfile";
import Login from "./Login";
import Logout from "./Logout";
import ChangePassword from "./ChangePassword";
import ProtectedRoute from "./ProtectedRoute";

function AppRouterInner() {
    const token = localStorage.getItem('token');
    const location = useLocation();
    const navigate = useNavigate();
    const hideNavbarPaths = ['/', '/login'];

    // Normalize pathname (remove trailing slash) for comparison
    const pathname = location.pathname.replace(/\/$/, '') || '/';
    const shouldShowNavbar = token && !hideNavbarPaths.includes(pathname);

    // Per-tab session handling:
    // - sessionStorage holds a per-tab `tabId` which survives reloads but is cleared on tab close.
    // - If a token exists in localStorage but there's no `tabId`, this is a new tab after the previous one was closed.
    //   In that case we require login: best-effort call /api/logout to invalidate the token and clear it locally, then redirect to /login.
    React.useEffect(() => {
        const ensureTabSession = async () => {
            try {
                const existingTabId = sessionStorage.getItem('tabId');
                if (!existingTabId) {
                    // New tab (not a reload). Create a tabId so subsequent reloads are preserved.
                    const newTabId = generateUUID();
                    sessionStorage.setItem('tabId', newTabId);

                    // If a token exists, this means the previous tab left a token behind — require login now.
                    if (token) {
                        // Best-effort server logout to invalidate token. Use keepalive-friendly fetch.
                        try {
                            await fetch('/api/logout', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ token }), keepalive: true });
                        } catch (e) {
                            // ignore network errors
                        }
                        localStorage.removeItem('token');
                        // Redirect to login so the UI reflects the logged-out state.
                        navigate('/login', { replace: true });
                    }
                }
            } catch (e) {
                // ignore errors (don't block app mount)
            }
        };
        ensureTabSession();
    }, []);

    // Small utility: generate a UUID v4
    function generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    return (
        <div className="app-container">
            {shouldShowNavbar && <Navbar />}
            <div className="main-content">
                <Routes>
                    <Route path="/login" element={<div className="auth-page-wrapper"><Login /></div>} />
                    <Route path="/logout" element={<Logout />} />
                    <Route path="/change-password" element={token ? <ChangePassword /> : <Navigate to="/login" replace />} />
                    <Route path="/" element={<div className="auth-page-wrapper"><Login /></div>} />
                    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                    <Route path="/faculty-profiles" element={<ProtectedRoute><FacultyProfiles /></ProtectedRoute>} />
                    <Route path="/student-profiles" element={<ProtectedRoute><StudentProfiles /></ProtectedRoute>} />
                    <Route path="/system-settings" element={<ProtectedRoute><SystemSettings /></ProtectedRoute>} />
                    <Route path="/my-profile" element={<ProtectedRoute><MyProfile /></ProtectedRoute>} />
                    <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
                </Routes>
            </div>
        </div>
    );
}

function AppRouter() {
    return (
        <Router>
            <AppRouterInner />
        </Router>
    );
}

if (document.getElementById("app")) {
    ReactDOM.render(<AppRouter />, document.getElementById("app"));
}

export default AppRouter;
