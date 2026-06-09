import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import authConfig from '../config/keyloack.config.json';
import { useRevoAppContext } from '@revoapp/revoapp';
import { Button } from 'primereact/button';

export const decodeJWT = (token) => {
    try {
        const payload = token.split('.')[1];
        const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
        return decoded;
    } catch (e) {
        console.error('Failed to decode token:', e);
        return null;
    }
};

const AuthCallbackOIDC = () => {
    const navigate = useNavigate();
    const { showRevoAppToast } = useRevoAppContext();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fungsi untuk menangani logout OIDC
    const handleInvokeSessionInvalid = () => {
        const oidcConfig = localStorage.getItem('oidcConfig');
        if (oidcConfig) {
            try {
                const config = JSON.parse(oidcConfig);
                // Redirect ke endpoint logout Keycloak
                if (config.end_session_endpoint) {
                    const idToken = localStorage.getItem('idToken');
                    const redirectUri = encodeURIComponent(`${window.location.origin}${process.env.REACT_APP_PUBLIC_PATH}/`);
                    window.location.href = `${config.end_session_endpoint}?id_token_hint=${idToken}&post_logout_redirect_uri=${redirectUri}`;
                    localStorage.removeItem('idToken');
                    return; // Hentikan eksekusi jika redirect berhasil
                }
            } catch (error) {
                console.error('Error parsing OIDC config:', error);
            }
        }
    };

    useEffect(() => {
        const handleCallback = async () => {
            const params = new URLSearchParams(window.location.search);
            const code = params.get('code');
            const sessionState = params.get('session_state');

            if (!code) {
                setError('Kode otorisasi tidak ditemukan. Silakan coba login kembali.');
                setLoading(false);
                return;
            }

            try {
                const response = await axios.post(
                    authConfig.backend_token_url,
                    new URLSearchParams({
                        client_id: authConfig.client_id,
                        grant_type: 'authorization_code',
                        redirect_uri: `${window.location.origin}${process.env.REACT_APP_PUBLIC_PATH}/#/auth/callbackoidc`,
                        code,
                        session_state: sessionState,
                    }),
                    {
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded',
                        },
                    }
                );

                const { access_token, id_token, refresh_token } = response.data;
                localStorage.setItem('accessToken', access_token);
                localStorage.setItem('idToken', id_token);
                localStorage.setItem('refreshToken', refresh_token);
                localStorage.setItem('jsonAccessToken', JSON.stringify(decodeJWT(access_token)));

                window.location.href = `${window.location.origin}${process.env.REACT_APP_PUBLIC_PATH}#${process.env.REACT_APP_ROUTE_PATH}/demo`;
            } catch (err) {
                console.error('Gagal menukar kode otorisasi:', err);
                const errorMessage = err.response?.data?.error_description || err.response?.data?.error || 'Terjadi kesalahan saat login.';
                setError(`Login Gagal: ${errorMessage}`);
                setLoading(false);
                showRevoAppToast('error', `Failed to login, ${err?.response?.data?.error}`);
            }
        };

        handleCallback();
    }, [showRevoAppToast]);

    if (loading) {
        return <div>Processing login...</div>;
    }

    if (error) {
        return (
            <div style={{ padding: '2rem', textAlign: 'center', border: '1px solid #ffcdd2', borderRadius: '8px', backgroundColor: '#fff5f5' }}>
                <h2 style={{ color: '#d32f2f' }}>Terjadi Kesalahan</h2>
                <p style={{ color: '#555', marginBottom: '1.5rem' }}>{error}</p>
                <div className="flex justify-content-center gap-2">
                    <Button label="Coba Login Lagi" icon="pi pi-refresh" onClick={() => navigate('/revologin')} />
                    {/* Tombol Baru Ditambahkan Di Sini */}
                    <Button
                        label="Invoke Session Invalid"
                        icon="pi pi-times-circle"
                        className="p-button-warning"
                        onClick={handleInvokeSessionInvalid}
                    />
                </div>
            </div>
        );
    }

    return null;
};

export default AuthCallbackOIDC;