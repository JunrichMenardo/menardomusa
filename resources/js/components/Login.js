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
    <div className="auth-page">
      <h2>Login</h2>
      {message && <p className="message">{message}</p>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email:</label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
          />
        </div>
        <div className="form-group">
          <label>Password:</label>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            required
          />
        </div>
        <button type="submit">Login</button>
      </form>
    </div>
  );
}

export default Login;
