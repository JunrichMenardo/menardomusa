import React, { useState } from "react";
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import "../../sass/Auth.scss";

function Login({ onLogin }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // If using Laravel Sanctum session auth we might need the CSRF cookie first.
      // Attempt to hit /sanctum/csrf-cookie but ignore errors if not used.
      try { await axios.get('/sanctum/csrf-cookie'); } catch (err) { /* ignore */ }

      const res = await axios.post('/api/login', form);
      const data = res.data;
      if (data.token) {
        localStorage.setItem('token', data.token);
        setMessage('✅ Login successful!');
        if (onLogin) onLogin();
        navigate('/dashboard');
      } else {
        setMessage(data.message || '❌ Invalid credentials');
      }
    } catch (err) {
      console.error('Login error', err.response?.data || err.message || err);
      setMessage('❌ Error logging in');
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-page">
        <div className="brand-icon">
          <div className="brand-shape" aria-hidden="true">
            {/* Inline SVG school/graduation icon to avoid relying on external icon fonts */}
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
              <path d="M12 2L1 7l11 5 9-4.09V17a1 1 0 0 1-1 1h-3v2h4a1 1 0 0 0 1-1V7L12 2z" fill="#ffffff"/>
              <path d="M6 12v4a2 2 0 0 0 2 2h8v-2H8v-4l4 2 4-2v2" fill="#ffffff" opacity="0.9"/>
            </svg>
          </div>
        </div>

        <h3 className="welcome">Welcome Back</h3>
        <p className="subtitle">Student & Faculty Profile Management System</p>

        {message && <p className="message">{message}</p>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Username</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter your username"
              required
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
            />
          </div>

          <button type="submit" className="btn-signin"><i className="fas fa-sign-in-alt"></i> Sign In</button>
        </form>
      </div>
    </div>
  );
}

export default Login;
