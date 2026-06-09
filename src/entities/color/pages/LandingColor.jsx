import React from 'react';
import { useDispatch } from 'react-redux';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import Header from '../../../shared/components/Header';
import FileUploadHeader from '../../../shared/components/FileUploadHeader';
import DataTableAdd from '../../../shared/components/table/DataTableAdd';
import { setLazyState } from '../redux/color.reducer';
import { useColor } from '../hooks/useColor';
import {FilterMatchMode} from "primereact/api";
import {datetimeConvert} from "../../../shared/services/datetimeConvert";

const getColorColumns = ({
    showRevoConfirmDialog,
    editingRow,
    handleStartEditing,
    handleCancelEditing,
    onSaveEditing,
    createNewData,
    editMode,
    vcode,
    setVcode,
    vdescription,
    setVdescription,
    vcodeValid,
    vdescriptionValid,
    permissions,
    deleteTOP
}) => {
    return [
        {
            field: 'actions',
            header: 'ACTION',
            body: (rowData) => {
                if (rowData.id === 'new') return null;
                if (rowData.id === editingRow?.id) {
                    return (
                        <div className="flex gap-2">
                            <Button
                                icon="pi pi-check"
                                severity="primary"
                                style={{ backgroundColor: 'transparent', borderColor: 'transparent', color: 'var(--primary-color)' }}
                                rounded
                                text
                                disabled={createNewData}
                                onClick={onSaveEditing}
                                aria-label="Save Edit"
                            />
                            <Button
                                icon="pi pi-times"
                                severity="primary"
                                style={{ backgroundColor: 'transparent', borderColor: 'transparent', color: 'var(--primary-color)' }}
                                rounded
                                text
                                disabled={createNewData}
                                onClick={handleCancelEditing}
                                aria-label="Cancel Edit"
                            />
                        </div>
                    );
                }
                return (
                    <div className="flex gap-2">
                        {permissions?.canUpdate && (
                            <Button
                                icon="pi pi-pencil"
                                style={{ color: createNewData || !!editMode ? '#ccc' : 'var(--primary-color)' }}
                                rounded
                                text
                                disabled={createNewData || editMode}
                                onClick={() => handleStartEditing(rowData)}
                                aria-label={`Edit row ${rowData.id}`}
                            />
                        )}
                        {permissions?.canDelete && (
                            <Button
                                icon="pi pi-trash"
                                style={{ color: createNewData || !!editMode ? '#ccc' : 'var(--primary-color)' }}
                                rounded
                                text
                                disabled={createNewData || editMode}
                                onClick={() => showRevoConfirmDialog('Konfirmasi', `Apakah anda yakin ingin menghapus Warna: ${rowData?.vdescription}?`, () => deleteTOP(rowData))}
                                aria-label={`Delete row ${rowData.id}`}
                            />
                        )}
                    </div>
                );
            },
            reorderable: false
        },
        {
            field: 'vcode',
            header: 'KODE WARNA',
            filter: true,
            sortable: true,
            newform: (
                <>
                    <InputText style={{ width: '100%' }} autoFocus value={vcode} onChange={(e) => setVcode(e.target.value)} invalid={!vcodeValid} placeholder="Input Kode Warna" maxLength={20} />
                    <p className="text-xs my-0">
                        required (max.length 20)<span className="text-red-500"> *</span>
                    </p>
                </>
            ),
            body: (rowData) =>
                editingRow.id === rowData.id ? (
                    <>
                        <InputText style={{ width: '100%' }} autoFocus value={vcode} onChange={(e) => setVcode(e.target.value)} invalid={!vcodeValid} placeholder="Input Kode Warna" maxLength={20} />
                        <p className="text-xs my-0">
                            required (max.length 20)<span className="text-red-500"> *</span>
                        </p>
                    </>
                ) : (
                    rowData.vcode
                ),
            reorderable: true,
            filterType: 'onlyOneOf'
        },
        {
            field: 'vdescription',
            header: 'DESKRIPSI',
            filter: true,
            sortable: true,
            newform: (
                <>
                    <InputText style={{ width: '100%' }} value={vdescription} onChange={(e) => setVdescription(e.target.value)} invalid={!vdescriptionValid} placeholder="Input Deskripsi" maxLength={50} />
                    <p className="text-xs my-0">
                        required (max.length 50)<span className="text-red-500"> *</span>
                    </p>
                </>
            ),
            body: (rowData) =>
                editingRow.id === rowData.id ? (
                    <>
                        <InputText style={{ width: '100%' }} value={vdescription} onChange={(e) => setVdescription(e.target.value)} invalid={!vdescriptionValid} placeholder="Input Deskripsi" maxLength={50} />
                        <p className="text-xs my-0">
                            required (max.length 50)<span className="text-red-500"> *</span>
                        </p>
                    </>
                ) : (
                    rowData.vdescription
                ),
            reorderable: true
        },

        {
            field: 'vcreateby',
            header: 'CREATED BY',
            sortable: true,
            filter: true
        },
        {
            field: 'dcreatedatetime',
            header: 'CREATED DATE',
            sortable: true,
            body: (rowData) => <span>{datetimeConvert(rowData.dcreatedatetime, { showTime: true, showSeconds: true })}</span>,
            filter: true,
            filterType: 'date'
        },
        {
            field: 'vmodifiedby',
            header: 'MODIFIED BY',
            sortable: true,
            filter: true
        },
        {
            field: 'dmodifieddatetime',
            header: 'MODIFIED DATE',
            sortable: true,
            body: (rowData) => <span>{datetimeConvert(rowData.dmodifieddatetime, { showTime: true, showSeconds: true })}</span>,
            filter: true,
            filterType: 'date'
        }
    ];
};

const LandingColor = () => {
    const menuUrl = '/app/product/color'; // Sesuaikan dengan URL menu Anda
    const dispatch = useDispatch();

    // Memanggil custom hook untuk mendapatkan semua state dan logic
    const {
        colors,
        loading,
        totalRecords,
        lazyState,
        permissions,
        createNewData,
        selectedItems,
        setSelectedItems,
        vcode,
        setVcode,
        vdescription,
        setVdescription,
        loadingSave,
        editMode,
        editingRow,
        vcodeValid,
        vdescriptionValid,
        onSaveNewData,
        onDeleteSelected,
        deleteTOP,
        onSaveEditing,
        handleCancelEditing,
        handleStartNew,
        handleStartEditing,
        onUpload,
        onExportData,
        showRevoConfirmDialog,
        multipleDeleteMessage,
        downloadTemplateData
    } = useColor(menuUrl);

    // Model data kosong untuk baris baru di tabel
    const emptyDataModel = {
        id: 'new',
        vcode: '',
        vdescription: ''
    };

    // Definisi kolom untuk DataTable
    const columns = getColorColumns({
        showRevoConfirmDialog,
        editingRow,
        handleStartEditing,
        handleCancelEditing,
        onSaveEditing,
        createNewData,
        editMode,
        vcode,
        setVcode,
        vdescription,
        setVdescription,
        vcodeValid,
        vdescriptionValid,
        permissions,
        deleteTOP
    });

    return (
        <>
            <Header title={'Master Warna'} showNewButton={false} showFilter={false} showSearch={false} />
            {permissions?.canUpload && (
                <FileUploadHeader onUpload={onUpload} exportData={onExportData} downloadTemplateData={downloadTemplateData} processBe={true} showDownloadTemplateButton={true} showExportButton={true} selectedItemsCount={selectedItems.length} />
            )}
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
                    value={colors}
                    loading={loading}
                    columns={columns}
                    selectedItems={selectedItems}
                    setSelectedItems={setSelectedItems}
                    lazyState={lazyState}
                    totalRecords={totalRecords}
                    onPage={(e) => {
                        console.warn('ON PAGE: ', e);
                        dispatch(setLazyState({ ...lazyState, first: e.first, rows: e.rows, page: e.page + 1 }));
                    }}
                    onSort={(e) =>
                        dispatch(
                            setLazyState({
                                ...lazyState,
                                sortField: e.sortField,
                                sortOrder: e.sortOrder === 1 ? 'asc' : 'desc'
                            })
                        )
                    }
                    onFilter={(e) => dispatch(setLazyState({ ...lazyState, first: 0, page: 1, filters: e.filters }))}
                    createNewData={createNewData}
                    setCreateNewData={handleStartNew}
                    onSaveNew={onSaveNewData}
                    handleCancelEditing={handleCancelEditing}
                    onDeleteSelected={() => showRevoConfirmDialog('Konfirmasi', multipleDeleteMessage(selectedItems, 'vdescription'), onDeleteSelected)}
                    editMode={editMode}
                    loadingSave={loadingSave}
                    emptyDataModel={emptyDataModel}
                    onSaveEdit={onSaveEditing}
                    canCreate={permissions?.canCreate}
                    canDelete={permissions?.canDelete}
                    scrollHeight="calc(100vh - 450px)"
                />
            </div>
        </>
    );
};

export default LandingColor;
