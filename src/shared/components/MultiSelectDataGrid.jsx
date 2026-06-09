import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import { useSelector, useDispatch } from 'react-redux';
import { MultiSelect } from 'primereact/multiselect';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { OverlayPanel } from 'primereact/overlaypanel';
import { Button } from 'primereact/button';

// --- Helper Functions (tidak perlu diubah) ---
const getDataKeyField = (data) => {
    if (!data || data.length === 0) return 'id';
    if ('id' in data[0]) return 'id';
    if ('value' in data[0]) return 'value';
    return Object.keys(data[0])[0];
};

const getDisplayLabel = (option, valueLabel) => {
    if (!option) return '';
    if (Array.isArray(valueLabel)) {
        return valueLabel.map(lbl => option[lbl]).filter(Boolean).join(' - ');
    }
    return option[valueLabel] ?? option.label ?? option.name ?? option.value ?? option.id ?? '';
};

const getNumericSortOrder = (order) => {
    if (order === 'asc') return 1;
    if (order === 'desc') return -1;
    return null;
};


const MultiSelectDataGrid = ({
                                 // Props tidak berubah
                                 reduxSelector,
                                 fetchDataAction,
                                 setLazyStateAction,
                                 dataDummy: dataDummyProp,
                                 lazyState: lazyStateProp,
                                 loading: loadingProp,
                                 totalRecords: totalRecordsProp,
                                 setLazyState: setLazyStateProp,
                                 columns = [],
                                 valueLabel,
                                 selectedData,
                                 setSelectedData = () => {},
                                 onChange = () => {},
                                 rowsPerPageOptions = [10, 25, 50, 100],
                                 scrollHeight = '400px',
                                 placeholder,
                                 ...rest
                             }) => {
    // Logika state dan hooks di atas tidak perlu diubah
    const dispatch = useDispatch();
    const isSmartMode = !!reduxSelector;
    const op = useRef(null);

    const reduxSlice = useSelector(reduxSelector || (() => ({})));

    const data = isSmartMode ? (reduxSlice.items ?? []) : (dataDummyProp ?? []);
    const lazyState = isSmartMode ? reduxSlice.lazyState : lazyStateProp;
    const loading = isSmartMode ? reduxSlice.loading : loadingProp;
    const totalRecords = isSmartMode ? reduxSlice.totalRecords : totalRecordsProp;

    const setLazyState = useCallback((newState) => {
        if (isSmartMode && setLazyStateAction) {
            dispatch(setLazyStateAction(newState));
        } else if (!isSmartMode && setLazyStateProp) {
            setLazyStateProp(newState);
        }
    }, [isSmartMode, dispatch, setLazyStateAction, setLazyStateProp]);

    useEffect(() => {
        if (isSmartMode && lazyState && fetchDataAction) {
            dispatch(fetchDataAction(lazyState));
        }
    }, [isSmartMode, dispatch, lazyState, fetchDataAction]);

    const [selectedItems, setSelectedItems] = useState([]);
    const dataKey = useMemo(() => getDataKeyField(data), [data]);
    const dataWithDisplayLabel = useMemo(() => {
        if (!valueLabel) return data;
        return data.map(item => ({
            ...item,
            displayLabel: getDisplayLabel(item, valueLabel)
        }));
    }, [data, valueLabel]);

    useEffect(() => {
        setSelectedItems(selectedData || []);
    }, [selectedData]);

    const handleSelectionChange = useCallback((e) => {
        const newSelection = e.value;
        setSelectedItems(newSelection);
        setSelectedData(newSelection);
        onChange({ value: newSelection });
    }, [setSelectedData, onChange]);

    const onPage = useCallback((e) => {
        setLazyState({ ...lazyState, first: e.first, rows: e.rows, page: e.page + 1 });
    }, [lazyState, setLazyState]);

    const onSort = useCallback((e) => {
        const sortOrder = e.sortOrder === 1 ? 'asc' : 'desc';
        setLazyState({ ...lazyState, sortField: e.sortField, sortOrder });
    }, [lazyState, setLazyState]);

    const onFilter = useCallback((e) => {
        setLazyState({ ...lazyState, first: 0, page: 0, filters: e.filters });
    }, [lazyState, setLazyState]);

    const clearSelection = () => {
        setSelectedItems([]);
        setSelectedData([]);
        onChange({ value: [] });
    };

    // --- PERBAIKAN UTAMA DIMULAI DI SINI ---

    // 1. Definisikan props dasar untuk DataTable yang berlaku di kedua mode.
    const dataTableProps = {
        value: dataWithDisplayLabel,
        paginator: true,
        rows: lazyState?.rows || 10,
        rowsPerPageOptions,
        filterDisplay: "row",
        selectionMode: "multiple",
        removableSort: true,
        scrollable: true,
        scrollHeight,
        className: "p-datatable-sm p-datatable-gridlines",
        selection: selectedItems,
        onSelectionChange: handleSelectionChange,
        dataKey,
        loading,
    };

    // 2. Tambahkan properti khusus mode 'lazy' HANYA JIKA dalam 'isSmartMode'.
    if (isSmartMode) {
        Object.assign(dataTableProps, {
            lazy: true,
            first: lazyState?.first,
            totalRecords: totalRecords,
            sortField: lazyState?.sortField,
            sortOrder: getNumericSortOrder(lazyState?.sortOrder),
            filters: lazyState?.filters,
            onPage: onPage,
            onSort: onSort,
            onFilter: onFilter,
        });
    }

    return (
        <>
            {/* Bagian MultiSelect untuk menampilkan chip tidak berubah */}
            <button
                onClick={(e) => op.current.toggle(e)}
                className="p-multiselect p-component p-inputwrapper w-full border-none p-0 text-left"
            >
                <MultiSelect
                    value={selectedItems}
                    options={selectedItems}
                    onChange={(e) => handleSelectionChange(e)}
                    optionLabel="displayLabel"
                    placeholder={placeholder || 'Pilih data...'}
                    display="chip"
                    className="w-full"
                    panelStyle={{ display: 'none' }}
                    {...rest}
                />
            </button>

            <OverlayPanel ref={op} dismissable style={{ width: 'auto' }} pt={{
                content: {
                    style: {
                        padding: '1rem'
                    }
                }
            }}>
                <div style={{ minWidth: '500px' }}>
                    <div className="flex justify-content-between align-items-center mb-3">
                        <div className="flex flex-wrap align-items-center gap-1">
                            <Button label="Clear" severity="danger" size="small" outlined onClick={clearSelection} />
                        </div>
                        <Button icon="pi pi-times" severity="danger" text rounded size="small" aria-label="Close" onClick={() => op.current.hide()} />
                    </div>

                    {/* 3. Gunakan spread operator untuk menerapkan props yang sudah dikondisikan */}
                    <DataTable {...dataTableProps}>
                        <Column selectionMode="multiple" headerStyle={{ width: '3rem' }}></Column>
                        {columns.map((col) => (
                            <Column
                                key={col.field}
                                {...col}
                                filter={col.filter !== false}
                                sortable={col.sortable !== false}
                            />
                        ))}
                    </DataTable>
                </div>
            </OverlayPanel>
        </>
    );
};

// PropTypes tidak berubah
MultiSelectDataGrid.propTypes = {
    reduxSelector: PropTypes.func,
    fetchDataAction: PropTypes.func,
    setLazyStateAction: PropTypes.func,
    dataDummy: PropTypes.array,
    lazyState: PropTypes.object,
    loading: PropTypes.bool,
    totalRecords: PropTypes.number,
    setLazyState: PropTypes.func,
    columns: PropTypes.arrayOf(PropTypes.object).isRequired,
    valueLabel: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.arrayOf(PropTypes.string)
    ]).isRequired,
    selectedData: PropTypes.any,
    setSelectedData: PropTypes.func,
    onChange: PropTypes.func,
    rowsPerPageOptions: PropTypes.arrayOf(PropTypes.number),
    scrollHeight: PropTypes.string,
    placeholder: PropTypes.string,
};

export default MultiSelectDataGrid;