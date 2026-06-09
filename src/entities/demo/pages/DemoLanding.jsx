import React from 'react';
import Header from '../../../shared/components/Header';
import { Card } from 'primereact/card';
import { useNavigate } from 'react-router-dom';
import { Ripple } from 'primereact/ripple';
import { Tag } from 'primereact/tag';
import PropTypes from 'prop-types';

const DemoCard = ({ title, description, path, sharedComponent, page }) => {
    const navigate = useNavigate();
    return (
        <div className="col-12 md:col-6 lg:col-4 p-3">
            <Card title={title} className="p-ripple cursor-pointer hover:shadow-2 transition-duration-150 h-full" onClick={() => navigate(path)}>
                <p className="mx-3 mb-3 mt-0">{description}</p>
                <div className="mb-2">{sharedComponent && <Tag value={`Shared Komponen: ${sharedComponent}.jsx`}></Tag>}</div>
                <div className="mb-0">
                    <Tag value={`Page: ${page}.jsx`}></Tag>
                </div>
                <Ripple />
            </Card>
        </div>
    );
};

DemoCard.propTypes = {
    title: PropTypes.string,
    description: PropTypes.string,
    path: PropTypes.string,
    sharedComponent: PropTypes.string,
    page: PropTypes.string
};

const DemoLanding = () => {
    const demos = [
        {
            title: 'Tabel dengan 2-Level Grouping',
            description: 'Contoh penggunaan dengan header grup 2 baris (misal: Grup > Sub-Header).',
            path: `2-level-grouping`,
            sharedComponent: 'DataTableAdd',
            page: 'TwoLevelGrouping'
        },
        {
            title: 'Tabel dengan 3-Level Grouping',
            description: 'Contoh penggunaan dengan header grup 3 baris (misal: Grup > Sub-Grup > Sub-Header).',
            path: `3-level-grouping`,
            sharedComponent: 'DataTableAdd',
            page: 'ThreeLevelGrouping'
        }
    ];

    const demos2 = [
        {
            title: 'Form dengan Dropdown DataGrid Lazy',
            description: 'Contoh penggunaan Dropdown DataGrid Lazy pada pengisisan Form',
            path: `lazy-dropdown-with-datatable`,
            sharedComponent: 'DataGridDropdownLazy',
            page: 'LazyDataTableDropdownDemo'
        }
    ];

    const demos3 = [
        {
            title: 'Multi Select with DataGrid Lazy or Non-Lazy',
            description: 'Contoh penggunaan Multiselect Dropdown DataTable pada pengisisan Form',
            path: `multiselect-datatable`,
            sharedComponent: 'MultiSelectDataGrid',
            page: 'MultiSelectDataGridDemo'
        }
    ];

    const demos4 = [
        {
            title: 'Contoh Confirm Dialog',
            description: "Menampilkan dialog konfirmasi sebelum menjalankan sebuah aksi. Menggunakan 'showRevoConfirmDialog' dari @revoapp/revoapp versi 1.0.19",
            path: `confirm-dialog`,
            sharedComponent: '',
            page: 'ConfirmDialogDemo'
        }
    ];

    const demos5 = [
        {
            title: 'Contoh Komunikasi Multi-Tab',
            description: 'Mengirim dan menerima pesan antar tab browser secara real-time menggunakan BroadcastChannel (BroadcastChannel API).',
            path: `multi-tab-demo`,
            sharedComponent: '',
            page: 'MultiTabDemo'
        }
    ];

    return (
        <>
            <Header title="DataTable Header Grouping Komponen" showExportButton={false} showFilter={false} showSearch={false} showNewButton={false} />

            <div className="grid">
                {demos.map((demo) => (
                    <DemoCard key={demo.path} {...demo} />
                ))}
            </div>

            <Header title="Dropdown DataGrid" showExportButton={false} showFilter={false} showSearch={false} showNewButton={false} />

            <div className="grid">
                {demos2.map((demo) => (
                    <DemoCard key={demo.path} {...demo} />
                ))}
            </div>

            <Header title="MultiSelect DataGrid Dropdown" showExportButton={false} showFilter={false} showSearch={false} showNewButton={false} />
            <div className="grid">
                {demos3.map((demo) => (
                    <DemoCard key={demo.path} {...demo} />
                ))}
            </div>

            <Header title="Popup Confirm Dialog" showExportButton={false} showFilter={false} showSearch={false} showNewButton={false} />
            <div className="grid">
                {demos4.map((demo) => (
                    <DemoCard key={demo.path} {...demo} />
                ))}
            </div>

            <Header title="Multi-Tab" showExportButton={false} showFilter={false} showSearch={false} showNewButton={false} />
            <div className="grid">
                {demos5.map((demo) => (
                    <DemoCard key={demo.path} {...demo} />
                ))}
            </div>
        </>
    );
};

export default DemoLanding;
DemoLanding.displayName = 'Demo';
DemoLanding.propTypes = {};
