import React from "react";
import { Link, useLocation } from "react-router-dom";
import "../../sass/Navbar.scss";

function Navbar() {
    const location = useLocation();

    return (
        <div className="sidebar">
            <div className="brand">
                <div className="brand-logo" aria-hidden>
                    {/* simple mark; keep it lightweight and dependency-free */}
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect width="24" height="24" rx="6" fill="#5b9df9" />
                        <path d="M6 9L12 6L18 9V15C18 16.1046 17.1046 17 16 17H8C6.89543 17 6 16.1046 6 15V9Z" fill="white" />
                    </svg>
                </div>
                <div className="brand-text">
                    <h3 className="sidebar-title">EduManage</h3>
                    <p className="sidebar-subtitle">Profile System</p>
                </div>
            </div>
            <ul className="nav-list">
                <li className={location.pathname === "/dashboard" ? "active" : ""}>
                    <Link to="/dashboard" className="nav-link">
                        <span className="nav-icon" aria-hidden>🏠</span>
                        <span className="nav-label">Dashboard</span>
                    </Link>
                </li>
                <li className={location.pathname === "/faculty-profiles" ? "active" : ""}>
                    <Link to="/faculty-profiles" className="nav-link">
                        <span className="nav-icon" aria-hidden>👨‍🏫</span>
                        <span className="nav-label">Faculty</span>
                    </Link>
                </li>
                <li className={location.pathname === "/student-profiles" ? "active" : ""}>
                    <Link to="/student-profiles" className="nav-link">
                        <span className="nav-icon" aria-hidden>🎓</span>
                        <span className="nav-label">Students</span>
                    </Link>
                </li>
                <li className={location.pathname === "/reports" ? "active" : ""}>
                    <Link to="/reports" className="nav-link">
                        <span className="nav-icon" aria-hidden>📄</span>
                        <span className="nav-label">Reports</span>
                    </Link>
                </li>
                <li className={location.pathname === "/system-settings" ? "active" : ""}>
                    <Link to="/system-settings" className="nav-link">
                        <span className="nav-icon" aria-hidden>⚙️</span>
                        <span className="nav-label">Settings</span>
                    </Link>
                </li>
                <li className={location.pathname === "/my-profile" ? "active" : ""}>
                    <Link to="/my-profile" className="nav-link">
                        <span className="nav-icon" aria-hidden>🙍</span>
                        <span className="nav-label">My Profile</span>
                    </Link>
                </li>
            </ul>
        </div>
    );
}

export default Navbar;
