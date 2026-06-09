import React, { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
const LandingDivision = lazy(() => import('./pages/LandingDivision'));
const DivisionForm = lazy(() => import('./pages/FormDivision'));
const DivisionRoutes = () => (
  <Routes>
    <Route path="/" element={<LandingDivision />} />
    <Route path="/new" element={<DivisionForm mode="create" />} />
    <Route path="/edit/:id" element={<DivisionForm mode="edit" />} />
    <Route path="/view/:id" element={<DivisionForm mode="view" />} />
  </Routes>
);
export default DivisionRoutes;
