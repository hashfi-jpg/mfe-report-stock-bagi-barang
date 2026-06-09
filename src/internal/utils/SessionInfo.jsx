import React, { useState } from 'react';
import { decodeJWT } from '../auth/AuthCallbackOIDC';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';

const SessionInfo = () => {
    const token = localStorage.getItem('accessToken');
    const decoded = token ? decodeJWT(token) : {};
    const [visible, setVisible] = useState(false);

    const now = Math.floor(Date.now() / 1000);
    const timeRemaining = decoded.exp ? decoded.exp - now : 0;

    // ✅ FIX 1: Membuat fungsi getRoleList lebih aman
    const getRoleList = () => {
        const resources = decoded.resource_access || {};
        return Object.entries(resources).map(([app, { roles }]) => {
            // Cek apakah 'roles' adalah array. Jika ya, gabungkan. Jika tidak, tampilkan apa adanya.
            const displayRoles = Array.isArray(roles) ? roles.join(', ') : roles;
            return (
                <div key={app} className="pl-2">
                    <span className="font-bold">{app}:</span> {displayRoles}
                </div>
            );
        });
    };

    // ✅ FIX 2: Menangani jika decoded.role bisa berupa string atau array
    const mainRole = Array.isArray(decoded.role) ? decoded.role.join(', ') : decoded.role;

    // ✅ FIX 3 (Sudah Benar): Menangani decoded.aud
    const audience = Array.isArray(decoded.aud) ? decoded.aud.join(', ') : decoded.aud;

    const debugInfo = (
        <div className="p-3 border-1 surface-border border-round surface-card text-sm w-full">
            <div className="text-lg font-bold mb-3 text-primary">🔧 Developer Session Info</div>

            <div className="mb-2"><span className="font-medium">Username:</span> {decoded.preferred_username || decoded.name}</div>
            <div className="mb-2"><span className="font-medium">Email:</span> {decoded.email}</div>
            {/* Menggunakan variabel yang sudah aman */}
            <div className="mb-2"><span className="font-medium">Role:</span> {mainRole}</div>
            <div className="mb-2"><span className="font-medium">Session expires in:</span> {timeRemaining}s</div>
            <div className="mb-2"><span className="font-medium">Session ID:</span> {decoded.sid}</div>
            <div className="mb-2"><span className="font-medium">Issuer:</span> {decoded.iss}</div>
            {/* Menggunakan variabel yang sudah aman */}
            <div className="mb-2"><span className="font-medium">Audience:</span> {audience}</div>
            <div className="mb-2"><span className="font-medium">JWT ID:</span> {decoded.jti}</div>

            <div className="mt-3">
                <div className="font-medium mb-1">Resource Roles:</div>
                {/* Memanggil fungsi yang sudah aman */}
                <div className="pl-2">{getRoleList()}</div>
            </div>
        </div>
    );

    return (
        <>
            <Button
                label="Session Info"
                icon="pi pi-cog"
                className="p-button-sm"
                onClick={() => setVisible(true)}
            />

            <Dialog
                header={null}
                visible={visible}
                onHide={() => setVisible(false)}
                style={{ width: '50vw' }}
                breakpoints={{ '960px': '90vw' }}
            >
                {debugInfo}
            </Dialog>
        </>
    );
};

export default SessionInfo;