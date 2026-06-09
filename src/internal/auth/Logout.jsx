import React from 'react';
import { Button } from 'primereact/button';


const Logout = () => {

    const logout = () => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("code");
        localStorage.removeItem("session_state");
        localStorage.removeItem("jsonAccessToken");
        window.location.reload();
    }

    return (
        <Button label="Logout" onClick={logout} severity="danger" outlined tooltip="Logout" size="small" />
    )
}

export  default Logout;