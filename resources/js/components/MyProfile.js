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
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = React.useRef(null);

  // Fetch current user profile on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    axios.get('/api/profile', { headers })
      .then((res) => setProfile(res.data))
      .catch((err) => console.error(err));
  }, []);

  // keep avatarUrl in sync with profile if present
  useEffect(() => {
    if (profile && profile.avatar) setAvatarUrl(profile.avatar);
  }, [profile]);

  const getInitials = (fullName) => {
    if (!fullName) return 'U';
    const parts = fullName.split(' ').filter(Boolean);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  const triggerAvatarSelect = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    // preview immediately
    const tempUrl = URL.createObjectURL(file);
    setAvatarUrl(tempUrl);
    // attempt upload to API (best-effort)
    try {
      setUploading(true);
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const fd = new FormData();
      fd.append('avatar', file);
      const res = await axios.post('/api/profile/avatar', fd, { headers, headers: { ...headers, 'Content-Type': 'multipart/form-data' } });
      // if API returns new avatar URL, set it
      const newUrl = res.data?.avatar || res.data?.url || null;
      if (newUrl) {
        setAvatarUrl(newUrl);
        setProfile(prev => ({ ...prev, avatar: newUrl }));
        setMessage('✅ Avatar updated');
      } else {
        setMessage('✅ Avatar uploaded');
      }
    } catch (err) {
      console.error('Avatar upload failed', err.response?.data || err.message || err);
      setMessage('❌ Failed to upload avatar');
    } finally {
      setUploading(false);
      // reset file input value so the same file can be re-selected if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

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
      <div className="profile-card">
        <div className="profile-left">
          <div className="avatar-wrapper">
            <div className="avatar">
              {avatarUrl ? (
                <img src={avatarUrl} alt="avatar" />
              ) : (
                <span className="initials">{getInitials(profile.name)}</span>
              )}
              <button type="button" className="avatar-upload" onClick={triggerAvatarSelect} title="Change avatar">📷</button>
              <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
            </div>
          </div>
        </div>
        <div className="profile-right">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2>{profile.name || 'My Profile'}</h2>
              <p className="subtitle">{profile.email}</p>
            </div>
            <div>
              <button onClick={handleLogout} className="logout-btn">Logout</button>
            </div>
          </div>
        </div>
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
