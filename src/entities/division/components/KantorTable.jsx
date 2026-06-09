import React from 'react';
import PropTypes from 'prop-types';
import { Controller } from 'react-hook-form'; // <-- Import Controller
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Checkbox } from 'primereact/checkbox';
import DataTableAdd from '../../../shared/components/table/DataTableAdd';
import { useKantorTable } from '../hooks/useKantorTable';
import { FilterMatchMode } from 'primereact/api';

const getKantorTableColumns = ({ control, errors, createNewData, editMode, editingRow, handleSubmit, handleStartNew, handleStartEditing, handleCancelEditing, handleDeleteOneRow, isViewMode }) => {
    const getError = (fieldName) => errors[fieldName] && <small className="p-error">{errors[fieldName].message}</small>;
    return [
        {
            field: 'actions',
            header: 'ACTION',
            body: (rowData) => {
                if (rowData.id === 'new') return null;
                if (editMode && rowData.id === editingRow.id) {
                    return (
                        <div className="flex gap-2">
                            <Button icon="pi pi-check" severity="primary" rounded text onClick={handleSubmit} tooltip="Save" />
                            <Button icon="pi pi-times" severity="danger" rounded text onClick={handleCancelEditing} tooltip="Cancel" />
                        </div>
                    );
                }
                return (
                    <div className="flex gap-2">
                        {!isViewMode && <Button icon="pi pi-pencil" rounded text disabled={createNewData || editMode} onClick={() => handleStartEditing(rowData)} tooltip="Edit" />}
                        {!isViewMode && <Button icon="pi pi-trash" rounded text disabled={createNewData || editMode} onClick={() => handleDeleteOneRow(rowData)} tooltip="Delete" />}
                    </div>
                );
            }
        },
        {
            field: 'namaKantor',
            header: 'Nama Kantor',
            sortable: true,
            filter: true,
            body: (rowData) =>
                editMode && rowData.id === editingRow.id ? (
                    <Controller
                        name="namaKantor"
                        control={control}
                        rules={{ required: 'Nama Kantor wajib diisi.' }}
                        render={({ field, fieldState }) => (
                            <div>
                                <InputText {...field} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} placeholder="Input Nama Kantor" />
                                {getError('namaKantor')}
                            </div>
                        )}
                    />
                ) : (
                    rowData.namaKantor
                ),
            newform: createNewData ? (
                <Controller
                    name="namaKantor"
                    control={control}
                    rules={{ required: 'Nama Kantor wajib diisi.' }}
                    render={({ field, fieldState }) => (
                        <div>
                            <InputText {...field} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} placeholder="Input Nama Kantor" />
                            {getError('namaKantor')}
                        </div>
                    )}
                />
            ) : null
        },
        {
            field: 'isPrimary',
            header: 'Kantor Utama',
            sortable: true,
            filter: true,
            filterMatchMode: 'equals',
            filterMatchModeOptions: [
                { label: 'Equals', value: FilterMatchMode.EQUALS },
                { label: 'Not Equals', value: FilterMatchMode.NOT_EQUALS }
            ],
            filterType: 'boolean',
            body: (rowData) =>
                editMode && rowData.id === editingRow.id ? (
                    <Controller
                        name="isPrimary"
                        control={control}
                        render={({ field }) => (
                            <div className="flex justify-content-center">
                                <Checkbox {...field} checked={field.value} />
                            </div>
                        )}
                    />
                ) : (
                    <div className="flex justify-content-center">
                        <Checkbox disabled checked={rowData.isPrimary} />
                    </div>
                ),
            newform: createNewData ? (
                <Controller
                    name="isPrimary"
                    control={control}
                    render={({ field }) => (
                        <div className="flex justify-content-center">
                            <Checkbox {...field} checked={field.value} />
                        </div>
                    )}
                />
            ) : null
        },
        {
            field: 'alamat',
            header: 'Alamat',
            sortable: true,
            filter: true,
            body: (rowData) =>
                editMode && rowData.id === editingRow.id ? (
                    <Controller
                        name="alamat"
                        control={control}
                        rules={{ required: 'Alamat wajib diisi.' }}
                        render={({ field, fieldState }) => (
                            <div>
                                <InputText {...field} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} placeholder="Input Alamat" />
                                {getError('alamat')}
                            </div>
                        )}
                    />
                ) : (
                    rowData.alamat
                ),
            newform: createNewData ? (
                <Controller
                    name="alamat"
                    control={control}
                    rules={{ required: 'Alamat wajib diisi.' }}
                    render={({ field, fieldState }) => (
                        <div>
                            <InputText {...field} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} placeholder="Input Alamat" />
                            {getError('alamat')}
                        </div>
                    )}
                />
            ) : null
        },
        {
            field: 'nomorTelepon',
            header: 'Telepon',
            sortable: true,
            filter: true,
            body: (rowData) =>
                editMode && rowData.id === editingRow.id ? (
                    <Controller
                        name="nomorTelepon"
                        control={control}
                        rules={{
                            required: 'Nomor Telepon wajib diisi.',
                            pattern: { value: /^[0-9-]+$/, message: 'Hanya angka dan tanda hubung (-).' }
                        }}
                        render={({ field, fieldState }) => (
                            <div>
                                <InputText {...field} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} placeholder="Input No. Telp" />
                                {getError('nomorTelepon')}
                            </div>
                        )}
                    />
                ) : (
                    rowData.nomorTelepon
                ),
            newform: createNewData ? (
                <Controller
                    name="nomorTelepon"
                    control={control}
                    rules={{
                        required: 'Nomor Telepon wajib diisi.',
                        pattern: { value: /^[0-9-]+$/, message: 'Hanya angka dan tanda hubung (-).' }
                    }}
                    render={({ field, fieldState }) => (
                        <div>
                            <InputText {...field} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} placeholder="Input No. Telp" />
                            {getError('nomorTelepon')}
                        </div>
                    )}
                />
            ) : null
        }
    ];
};

const KantorTable = ({ divisionId, isViewMode, useMemoryMode = false, memoryData = [], setKantorInMemory }) => {
    const {
        dataLazy,
        loadingLazy,
        totalRecordsLazy,
        lazyState,
        onPageLazy,
        onSortLazy,
        onFilterLazy,
        perPageAllowed,
        control,
        errors,
        createNewData,
        editMode,
        editingRow,
        handleSubmit,
        handleStartNew,
        handleStartEditing,
        handleCancelEditing,
        handleDeleteBulkRows,
        handleDeleteOneRow,
        selectedItems,
        setSelectedItems
    } = useKantorTable(divisionId, useMemoryMode, memoryData, setKantorInMemory);

    const columns = getKantorTableColumns({
        control,
        errors,
        createNewData,
        editMode,
        editingRow,
        handleSubmit,
        handleStartNew,
        handleStartEditing,
        handleCancelEditing,
        handleDeleteOneRow,
        isViewMode
    });

    return (
        <DataTableAdd
            dataKey="id"
            title="Data Kantor"
            value={useMemoryMode ? memoryData : dataLazy}
            columns={columns}
            loading={useMemoryMode ? false : loadingLazy}
            createNewData={createNewData}
            editMode={editMode}
            onSaveNew={handleSubmit}
            onDeleteSelected={handleDeleteBulkRows}
            setCreateNewData={handleStartNew}
            selectedItems={selectedItems}
            setSelectedItems={setSelectedItems}
            canCreate={!isViewMode}
            canDelete={!isViewMode}
            showSelection={!isViewMode}
            // Konfigurasi Lazy
            useLazy={!useMemoryMode}
            lazyState={lazyState}
            totalRecords={totalRecordsLazy}
            onPage={onPageLazy}
            onSort={onSortLazy}
            onFilter={onFilterLazy}
            perPageAllowed={perPageAllowed}
        />
    );
};

KantorTable.propTypes = {
    divisionId: PropTypes.string,
    isViewMode: PropTypes.bool,
    useMemoryMode: PropTypes.bool,
    memoryData: PropTypes.array,
    setKantorInMemory: PropTypes.func
};

export default KantorTable;
