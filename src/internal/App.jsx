import React, { useEffect, useState } from 'react';
import ReactDOM from "react-dom/client";
import { HashRouter, Route, Routes } from 'react-router-dom';
import { RevoAppProvider, useRevoAppContext, useAuthority } from '@revoapp/revoapp';
import MainRoutes from "../MainRoutes";
import 'primereact/resources/primereact.min.css';
import 'primeflex/primeflex.min.css';
import 'primeicons/primeicons.css';
import { SpeedDial } from 'primereact/speeddial';
import { Button } from 'primereact/button';

import LocalStorageEditorDialog from './utils/LocalStorageEditorDialog';
import SessionTimer from './utils/SessionTimer';
import AuthCallbackOIDC from './auth/AuthCallbackOIDC';
import PropTypes from 'prop-types';
import { Divider } from 'primereact/divider';
import AppVersion from '../AppVersion';
import { fetchMenus } from './utils/fetchMenus';
import { Dropdown } from 'primereact/dropdown';
import { Tooltip } from 'primereact/tooltip';
import themes from './config/themes.config.json'
import HeaderMicrofrontend from './utils/HeaderMicrofrontend';

// Tambahkan rute baru di sini untuk standalone development
const routesConfig = [
    { path: '/division', label: 'Division' },
    { path: '/demo', label: 'Demo' },
    { path: '/color', label: 'Color' },
];

// Header Cabang refresh page when change
const refreshPageCabang = false;

const themeOptions = themes.themesApp;
document.documentElement.style.fontSize = '14px';
document.title = formatPathToEventName(process.env.REACT_APP_PUBLIC_PATH) || 'MFE';

// `processedPath` sekarang tidak memiliki garis miring di akhir.
const prefixRoutes = process.env.REACT_APP_ROUTE_PATH || 'app/sample';

function formatPathToEventName(path) {
    const formatted = path?.split('/').filter(Boolean).join('-') || '';
    return formatted;
}

const fullPath = formatPathToEventName(process.env.REACT_APP_PUBLIC_PATH);
const shortPath = fullPath.length > 12 ? fullPath.slice(0, 12) + '...' : fullPath;

export const optionTemplate = (option) => {
    if (option) {
        return <div style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>{option.label}</div>;
    }
    return <span>{option}</span>; // Fallback jika option tidak ada labelnya
};

const Sidebar = ({ setCollapse }) => {
    const [selectedTheme, setSelectedTheme] = useState(() => {
        const saved = localStorage.getItem('selectedTheme');
        return saved && themeOptions.some(t => t.value === saved) ? saved : themeOptions[0]?.value;
    });

    useEffect(() => {
        const themeLink = document.getElementById('theme-app');
        if (themeLink) {
            themeLink.href = selectedTheme;
        }
    }, []);

    useEffect(() => {
        localStorage.setItem('selectedTheme', selectedTheme);
    }, [selectedTheme]);

    return (
        <div
            className="w-fit h-screen p-4 shadow-2 flex flex-column"
            style={{ backgroundColor: 'var(--surface-card)', color: 'var(--text-primary)' }}
        >
            <div className="flex justify-between align-content-start align-items-start mb-4">
                <div className="flex flex-column">
                    {/* Tooltip target */}
                    <h2
                        className="text-xl font-semibold my-0"
                        data-pr-tooltip={fullPath}
                        data-pr-position="top"
                    >
                        {shortPath}
                    </h2>

                    {/* Attach Tooltip to any element with data-pr-tooltip */}
                    <Tooltip target="[data-pr-tooltip]" />

                    <p className="my-0">
                        Version: <AppVersion />
                    </p>
                </div>
                <Button icon="pi pi-times" className="p-button-text p-button-sm" onClick={() => setCollapse(true)} />
            </div>

            <ul className="list-none p-0 m-0 space-y-2">
                {routesConfig.map(route => {
                    if (route?.hide) return null;
                    return (
                        <li key={route.path}>
                            <a
                                href={`#${prefixRoutes}${route.path}`}
                                className="flex items-center gap-2 px-3 py-2 rounded-lg transition-colors"
                            >
                                <i className="pi pi-folder" />
                                <span>{route.label}</span>
                            </a>
                        </li>
                    );
                })}
            </ul>

            <div className="py-2" />
            <LocalStorageEditorDialog />
            <div className="py-2" />
            <Divider />
            <SessionTimer />
            {/* Theme Switcher */}
            <div className="mt-3">
                <p className="text-sm mb-2">Select Theme:</p>
                <Dropdown
                    options={themeOptions}
                    value={selectedTheme}
                    itemTemplate={optionTemplate}
                    style={{ maxWidth: '200px' }}
                    onChange={(e) => {
                        const themeLink = document.getElementById('theme-app');
                        if (themeLink) {
                            themeLink.href = e.value;
                        }
                        setSelectedTheme(e.value);
                    }}
                    placeholder="Choose Theme"
                    className="w-full"
                />
            </div>
        </div>
    )
};

Sidebar.propTypes = {
    setCollapse: PropTypes.func
};

const InitConfigStandalone = ({ children }) => {
    const { setAppId } = useRevoAppContext();
    const { setMenus } = useAuthority();

    useEffect( () => {
        if (setMenus) {
            fetchMenus(setMenus);
            console.log("Sukses Set Menus di App Host: ", setMenus);
        } else {
            console.log("Tidak bisa setMenus karena tidak ada setMenus: ", setMenus)
        }
    }, [setMenus]);

    useEffect(() => {
        try {
            setAppId('7019e97e-87bc-40fe-99fb-707196b12e4d');
            console.log("Success set App ID")
        }catch (e) {
            console.log("setAppId: ", setAppId);
            console.log("Error: ", e);
        }
    }, []);

    return (
        children
    )
}

const App = () => {
    const [collapsed, setCollapsed] = useState(false);

    const speedDialItems = [
        {
            label: 'Menu',
            icon: 'pi pi-bars',
            command: () => setCollapsed(false)
        }
    ];

    useEffect(() => {
        const tabId = `Tab-${Math.random().toString(36).substring(2, 9)}`;
        sessionStorage.setItem('tab-id', tabId);
    }, []);

    return (
        <RevoAppProvider>
            <InitConfigStandalone>
                <HashRouter>
                    <div className="flex h-screen overflow-hidden relative">
                        {!collapsed && <Sidebar setCollapse={setCollapsed} />}

                        <div className="flex-1 flex flex-col overflow-hidden relative">
                            <div className="flex-1 overflow-y-auto p-4">
                                <div className="max-w-7xl mx-auto">
                                    <HeaderMicrofrontend refreshPage={refreshPageCabang} />
                                    <Routes>
                                        <Route path={`${prefixRoutes}*`} element={<MainRoutes />} />

                                        {/*  INTERNAL MFE ROUTE APP NOT TO MODIFIED  */}
                                        <Route path="/auth/callbackoidc" element={<AuthCallbackOIDC />} />
                                    </Routes>
                                </div>
                            </div>

                            {/* SpeedDial di kiri bawah */}
                            <SpeedDial
                                model={speedDialItems}
                                direction="up"
                                style={{ position: 'fixed', bottom: '1rem', left: '1rem' }}
                                showIcon="pi pi-plus"
                                hideIcon="pi pi-times"
                            />
                        </div>
                    </div>
                </HashRouter>
            </InitConfigStandalone>
        </RevoAppProvider>
    );
};

const rootElement = document.getElementById("app");
if (!rootElement) throw new Error("Failed to find the root element");

const root = ReactDOM.createRoot(rootElement);
root.render(<App />);
