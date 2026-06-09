import React, { useEffect, useState } from 'react';
import Login from '../auth/Login';
import Logout from '../auth/Logout';
import { decodeJWT } from '../auth/AuthCallbackOIDC';
import { Divider } from 'primereact/divider';
import SessionInfo from './SessionInfo';

const SessionTimer = () => {
    const [timeRemaining, setTimeRemaining] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('accessToken');
        if (!token) {
            setLoading(false);
            console.warn('No token provided');
            return;
        }

        const decoded = decodeJWT(token);
        if (!decoded?.exp) {
            setLoading(false);
            console.warn('Invalid token');
            return;
        }

        const now = Math.floor(Date.now() / 1000);
        if (decoded.exp - now <= 0) {
            clearInterval(interval);
            setLoading(false);
        }

        const interval = setInterval(() => {
            const now = Math.floor(Date.now() / 1000);
            const remaining = decoded.exp - now;

            setTimeRemaining(remaining > 0 ? remaining : 0);

            if (decoded.exp - now <= 0) {
                setLoading(false);
            }
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    if (timeRemaining === null || timeRemaining === 0) return <Login onLoadToken={loading} />;

    return (
        <div className="flex flex-column items-center gap-2">
            <Logout />
            <Divider />
            <div className="text-lg rounded shadow inline-block">
                <p className="mb-0 mt-0">Session expires in: <strong>{timeRemaining}s</strong></p>
            </div>
            <SessionInfo />
        </div>
    );
};

export default SessionTimer;
