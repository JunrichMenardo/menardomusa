import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import axios from 'axios';

function ProtectedRoute({ children }) {
    const [status, setStatus] = useState('checking'); // 'checking' | 'ok' | 'unauth'

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            setStatus('unauth');
            return;
        }

    // validate token by calling a protected endpoint via axios
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
        axios.get('/api/profile', { headers })
            .then(() => setStatus('ok'))
            .catch(() => {
                localStorage.removeItem('token');
                setStatus('unauth');
            });
    }, []);

    if (status === 'checking') {
        // simple inline loader; keep minimal to avoid pulling another component
        return <div style={{padding:20}}>Checking authentication...</div>;
    }

    if (status === 'unauth') {
        return <Navigate to="/login" replace />;
    }

    return children;
}

export default ProtectedRoute;
