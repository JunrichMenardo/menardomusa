import React from "react";
import { Link, useLocation } from "react-router-dom";
import "../../sass/Navbar.scss";

function Navbar() {
    const location = useLocation();

    return (
        <div className="sidebar">
            <h3 className="sidebar-title">Profile Management</h3>
            <p className="sidebar-subtitle">System</p>
            <ul className="nav-list">
                <li className={location.pathname === "/dashboard" ? "active" : ""}>
                    <Link to="/dashboard">🏠 Dashboard</Link>
                </li>
                <li className={location.pathname === "/faculty-profiles" ? "active" : ""}>
                    <Link to="/faculty-profiles">👨‍🏫 Faculty Profiles</Link>
                </li>
                <li className={location.pathname === "/student-profiles" ? "active" : ""}>
                    <Link to="/student-profiles">🎓 Student Profiles</Link>
                </li>
                <li className={location.pathname === "/reports" ? "active" : ""}>
                    <Link to="/reports">📄 Reports</Link>
                </li>
                <li className={location.pathname === "/system-settings" ? "active" : ""}>
                    <Link to="/system-settings">⚙️ System Settings</Link>
                </li>
                <li className={location.pathname === "/my-profile" ? "active" : ""}>
                    <Link to="/my-profile">🙍 My Profile</Link>
                </li>
            </ul>
        </div>
    );
}

export default Navbar;
