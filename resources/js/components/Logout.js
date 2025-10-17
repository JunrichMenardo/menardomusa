import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from 'axios';

function Logout() {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    axios.post('/api/logout', null, { headers })
      .finally(() => {
        localStorage.removeItem('token');
        navigate('/login');
      });
  }, [navigate]);

  return <p>Logging out...</p>;
}

export default Logout;
