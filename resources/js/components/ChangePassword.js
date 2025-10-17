import React, { useState } from "react";

function ChangePassword() {
  const [form, setForm] = useState({ current_password: '', new_password: '', new_password_confirmation: '' });
  const [message, setMessage] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    fetch('/api/change-password', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify(form),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Failed');
        setMessage(data.message || 'Password updated');
      })
      .catch((err) => setMessage(err.message || 'Error'));
  };

  return (
    <div className="page change-password">
      <h2>Change Password</h2>
      {message && <p className="message">{message}</p>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Current Password</label>
          <input type="password" name="current_password" value={form.current_password} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label>New Password</label>
          <input type="password" name="new_password" value={form.new_password} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label>Confirm New Password</label>
          <input type="password" name="new_password_confirmation" value={form.new_password_confirmation} onChange={handleChange} required />
        </div>
        <button type="submit">Update Password</button>
      </form>
    </div>
  );
}

export default ChangePassword;
