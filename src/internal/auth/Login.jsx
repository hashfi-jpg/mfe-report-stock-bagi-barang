import React, { useState } from 'react';
import { Button } from 'primereact/button';
import authConfig from '../config/keyloack.config.json';
import axios from 'axios';
import PropsTypes from 'prop-types';

const Login = ({onLoadToken}) => {
    const keycloakUrl = process.env.REACT_APP_KEYCLOAK_BASE_URL;
    const [loading, setLoading] = useState(false);

    // Handle Keycloak or OAuth2 login
    const handleProviderOIDCLogin = async (providerUrl) => {
        setLoading(true);

        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("code");
        localStorage.removeItem("session_state");

        try {
            const url = authConfig.keycloak_url;
            const realm = authConfig.realm;
            const issuer = url + '/realms/' + realm;
            const wellknownUrl = `${issuer}/.well-known/openid-configuration`;

            const response = await axios.get(wellknownUrl);
            const oidcConfig = response.data;

            if (!oidcConfig) {
                alert('OIDC configuration is not loaded, \ncheck .env configuration')
                setLoading(false);
                return;
            }

            const redirectUrl = encodeURIComponent(`${window.location.origin}${process.env.REACT_APP_PUBLIC_PATH}/#/auth/callbackoidc`);
            const loginUrl = `${oidcConfig.authorization_endpoint}?response_type=code&client_id=${authConfig.client_id}&redirect_uri=${redirectUrl}&scope=openid profile email`;

            localStorage.setItem('loginProvider', 'oidc');
            window.location.href = loginUrl;
        } catch (e) {
            console.error(e);
            setLoading(false);
        }
    };

    return (
        <Button label={loading ? 'Process...' : 'Login'} loading={loading || onLoadToken} className="p-button-secondary w-full" onClick={() => handleProviderOIDCLogin(keycloakUrl)} />
    )
}

Login.propTypes = {
    onLoadToken: PropsTypes.bool
}

export default  Login;