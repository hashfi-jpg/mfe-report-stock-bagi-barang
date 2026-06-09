import React from 'react';
import { Button } from 'primereact/button';
import Header from '../../../shared/components/Header';
import ConfirmToast from '../../../shared/components/ConfirmToast';
import DataTableAdd from '../../../shared/components/table/DataTableAdd';
import { useLandingDivision } from '../hooks/useLandingDivision';
import '../style/styles.css';
import { FilterMatchMode } from 'primereact/api';

const getActionBodyTemplateLanding = ({ handleNavigate, prepareSingleDelete }) => {
    return [
        {
            field: 'actions',
            header: 'ACTION',
            body: (rowData) => (
                <div className="flex gap-2">
                    <Button icon="pi pi-eye" rounded text tooltip="View" onClick={() => handleNavigate(`view/${rowData.id}`)} />
                    <Button icon="pi pi-pencil" rounded text tooltip="Edit" onClick={() => handleNavigate(`edit/${rowData.id}`)} />
                    <Button icon="pi pi-trash" rounded text tooltip="Delete" onClick={() => prepareSingleDelete(rowData)} />
                </div>
            )
        },
        {
            field: 'kode',
            header: 'Kode',
            sortable: true,
            filter: true,
            // --- KONFIGURASI ONE-OF ---
            filterType: 'oneOf',
            filterMatchMode: 'in'
        },
        {
            field: 'nama',
            header: 'Nama',
            sortable: true,
            filter: true
        },
        {
            field: 'createdAt',
            header: 'Created At',
            sortable: true,
            filter: true,
            filterType: 'datetime',
            filterMatchMode: 'datetime',
            timeConfig: {
                dateIs: true,       // FilterMatchMode.DATE_IS -> pakai time
                dateIsNot: false,   // FilterMatchMode.DATE_IS_NOT -> tidak pakai time
                between: false,      // FilterMatchMode.BETWEEN -> pakai time
                dateAfter: true,    // FilterMatchMode.DATE_AFTER -> pakai time
                dateBefore: false   // FilterMatchMode.DATE_BEFORE -> tidak pakai time
            }
        }
    ];
};

const LandingDivision = () => {
    const { items, loading, totalRecords, lazyState, selectedItems, setSelectedItems, itemToDelete, setItemToDelete, handleNavigate, prepareSingleDelete, prepareBulkDelete, confirmDelete, handlePageChange, handleSortChange, handleFilterChange } =
        useLandingDivision();

    // Definisikan kolom untuk DataTableAdd
    const columns = getActionBodyTemplateLanding({
        handleNavigate,
        prepareSingleDelete
    });

    return (
        <div className="division-page">
            <Header title="Division" onNew={() => handleNavigate('new')} showSearch={false} showFilter={false} showExportButton={false} />

            {itemToDelete && <ConfirmToast showConfirm={!!itemToDelete} onAccept={confirmDelete} onReject={() => setItemToDelete(null)} headlineText="Konfirmasi Hapus" subheadlineText={itemToDelete.message} />}

            <div
                className="card"
                style={{
                    background: 'var(--surface-card)',
                    padding: '0.8rem',
                    borderRadius: '10px',
                    marginBottom: '1rem'
                }}
            >
                <DataTableAdd
                    title="Overview"
                    value={items}
                    loading={loading}
                    columns={columns}
                    selectedItems={selectedItems}
                    setSelectedItems={setSelectedItems}
                    lazyState={lazyState}
                    totalRecords={totalRecords}
                    onPage={handlePageChange}
                    onSort={handleSortChange}
                    onFilter={handleFilterChange}
                    onDeleteSelected={prepareBulkDelete} // Menggunakan prepareBulkDelete untuk hapus massal
                    canCreate={false} // Tombol "Add" tidak ditampilkan
                    canDelete={true} // Tombol "Delete" ditampilkan
                    editMode={false} // Tidak ada mode edit inline
                    createNewData={false} // Tidak ada mode create inline
                />
            </div>
        </div>
    );
};

export default LandingDivision;
