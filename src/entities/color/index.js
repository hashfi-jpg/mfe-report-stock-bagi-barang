import React from 'react';
import { Routes, Route } from 'react-router-dom';
import LandingColor from './pages/LandingColor';

const ColorMainRoutes = () => {
    return (
        <Routes>
            <Route path="/" element={<LandingColor />} />
        </Routes>
    );
};

export default ColorMainRoutes;
