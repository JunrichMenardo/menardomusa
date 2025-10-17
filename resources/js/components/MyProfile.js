import React, { useEffect, useState } from "react";
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import "../../sass/MyProfile.scss";

function MyProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    username: "",
  });

  const [passwordData, setPasswordData] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  const [message, setMessage] = useState("");

  // Fetch current user profile on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    axios.get('/api/profile', { headers })
      .then((res) => setProfile(res.data))
      .catch((err) => console.error(err));
  }, []);

  // Handle profile updates
  const handleProfileChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    axios.put('/api/profile', profile, { headers })
      .then(() => setMessage('✅ Profile updated successfully!'))
      .catch(() => setMessage('❌ Error updating profile.'));
  };

  // Handle password changes
  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    axios.put('/api/change-password', { current_password: passwordData.current_password, new_password: passwordData.new_password, new_password_confirmation: passwordData.confirm_password }, { headers })
      .then((res) => setMessage(res.data.message || '✅ Password updated!'))
      .catch(() => setMessage('❌ Error updating password.'));
  };

  const handleLogout = (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    axios.post('/api/logout', null, { headers })
      .finally(() => {
        localStorage.removeItem('token');
        navigate('/login');
        window.location.reload();
      });
  };

  return (
    <div className="page my-profile">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>My Profile</h2>
        <button onClick={handleLogout} style={{ background: '#e74c3c', color: '#fff', padding: '8px 12px', borderRadius: 6, border: 'none' }}>Logout</button>
      </div>
      {message && <p className="message">{message}</p>}

      {/* Profile Information */}
      <div className="section">
        <h3>Profile Information</h3>
        <form onSubmit={handleProfileSubmit}>
          <div className="form-group">
            <label>Name:</label>
            <input
              type="text"
              name="name"
              value={profile.name}
              onChange={handleProfileChange}
              required
            />
          </div>
          <div className="form-group">
            <label>Email:</label>
            <input
              type="email"
              name="email"
              value={profile.email}
              onChange={handleProfileChange}
              required
            />
          </div>
          <div className="form-group">
            <label>Username:</label>
            <input
              type="text"
              name="username"
              value={profile.username}
              onChange={handleProfileChange}
              required
            />
          </div>
          <button type="submit">Update Profile</button>
        </form>
      </div>

      {/* Change Password */}
      <div className="section">
        <h3>Change Password</h3>
        <form onSubmit={handlePasswordSubmit}>
          <div className="form-group">
            <label>Current Password:</label>
            <input
              type="password"
              name="current_password"
              value={passwordData.current_password}
              onChange={handlePasswordChange}
              required
            />
          </div>
          <div className="form-group">
            <label>New Password:</label>
            <input
              type="password"
              name="new_password"
              value={passwordData.new_password}
              onChange={handlePasswordChange}
              required
            />
          </div>
          <div className="form-group">
            <label>Confirm Password:</label>
            <input
              type="password"
              name="confirm_password"
              value={passwordData.confirm_password}
              onChange={handlePasswordChange}
              required
            />
          </div>
          <button type="submit">Update Password</button>
        </form>
      </div>
    </div>
  );
}

export default MyProfile;
