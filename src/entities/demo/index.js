import React from 'react';
import { Routes, Route } from 'react-router-dom';
import DemoLanding from './pages/DemoLanding';
import TwoLevelGrouping from './pages/TwoLevelGrouping';
import ThreeLevelGrouping from './pages/ThreeLevelGrouping';
import LazyDataTableDropdownDemo from './pages/LazyDataTableDropdownDemo';
import ConfirmDialogDemo from './pages/ConfirmDialogDemo';
import MultiTabDemo from './pages/MultiTabDemo';
import MultiSelectDataGridDemo from './pages/MultiSelectDataGridDemo';

const DemoMainRoutes = () => {
    return (
        <Routes>
            {/* MODIFIKASI: Hapus garis miring di depan path */}
            <Route path="/2-level-grouping" element={<TwoLevelGrouping />} />
            <Route path="/3-level-grouping" element={<ThreeLevelGrouping />} />
            <Route path="/lazy-dropdown-with-datatable" element={<LazyDataTableDropdownDemo />} />
            <Route path="/multiselect-datatable" element={<MultiSelectDataGridDemo />} />
            <Route path="confirm-dialog" element={<ConfirmDialogDemo />} />
            <Route path="multi-tab-demo" element={<MultiTabDemo />} />

            {/* Rute index untuk /demo */}
            <Route path="/" element={<DemoLanding />} />
        </Routes>
    );
};

export default DemoMainRoutes;