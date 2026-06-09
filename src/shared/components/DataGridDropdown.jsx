import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import { useSelector, useDispatch } from 'react-redux';
import { Dropdown } from 'primereact/dropdown';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { OverlayPanel } from 'primereact/overlaypanel';

// --- Helper Functions (Tidak berubah) ---
const getDataKeyField = (data) => {
    if (!data || data.length === 0) return 'value';
    if ('value' in data[0]) return 'value';
    if ('id' in data[0]) return 'id';
    return 'value';
};

const getDisplayLabel = (option, valueLabel) => {
    if (!option) return '';
    if (Array.isArray(valueLabel)) {
        return valueLabel
            .map((lbl) => option[lbl])
            .filter(Boolean)
            .join(' - ');
    }
    return option[valueLabel] ?? option.label ?? option.value ?? option.id ?? '';
};

const getNumericSortOrder = (order) => {
    if (order === 'asc') return 1;
    if (order === 'desc') return -1;
    return null;
};

// --- Komponen Fleksibel (Smart & Dumb) ---
const DataGridDropdown = ({
                              // Props untuk mode "Smart" (lazy)
                              reduxSelector,
                              fetchDataAction,
                              setLazyStateAction,

                              // Props untuk mode "Dumb" (non-lazy)
                              dataDummy: dataDummyProp,
                              lazyState: lazyStateProp,
                              loading: loadingProp,
                              totalRecords: totalRecordsProp,
                              setLazyState: setLazyStateProp,

                              // Props umum
                              useSingleFilter = false,
                              columns = [],
                              valueLabel,
                              selectedData,
                              setSelectedData = () => {},
                              onChange = () => {},
                              rowsPerPageOptions = [10, 25, 50, 100],
                              scrollHeight = '400px',
                              placeholder,
                              useRowsPerPage = true,
                              ...rest
                          }) => {
    const dispatch = useDispatch();
    const isSmartMode = !!reduxSelector;
    const op = useRef(null);
    const resizeObserverRef = useRef(null);

    const reduxSlice = useSelector(reduxSelector || (() => ({})));

    const data = isSmartMode ? (reduxSlice.items ?? []) : (dataDummyProp ?? []);
    const lazyState = isSmartMode ? reduxSlice.lazyState : lazyStateProp;
    const loading = isSmartMode ? reduxSlice.loading : loadingProp;
    const totalRecords = isSmartMode ? reduxSlice.totalRecords : totalRecordsProp;

    const setLazyState = useCallback(
        (newState) => {
            if (isSmartMode && setLazyStateAction) {
                dispatch(setLazyStateAction(newState));
            } else if (!isSmartMode && setLazyStateProp) {
                setLazyStateProp(newState);
            }
        },
        [isSmartMode, dispatch, setLazyStateAction, setLazyStateProp]
    );

    useEffect(() => {
        if (isSmartMode && lazyState && fetchDataAction) {
            dispatch(fetchDataAction(lazyState));
        }
    }, [isSmartMode, dispatch, lazyState, fetchDataAction]);

    const [selectedItem, setSelectedItem] = useState(null);
    const dataKey = useMemo(() => getDataKeyField(data), [data]);
    const dataWithDisplayLabel = useMemo(() => {
        if (!valueLabel) return data;
        return data.map((item) => ({
            ...item,
            displayLabel: getDisplayLabel(item, valueLabel)
        }));
    }, [data, valueLabel]);

    useEffect(() => {
        setSelectedItem(selectedData ?? null);
    }, [selectedData]);

    // --- PERBAIKAN LOGIKA HIDE ON SCROLL ---
    const handleScroll = useCallback((event) => {
        // Dapatkan elemen DOM dari OverlayPanel
        const panelElement = op.current?.getElement();

        // Jika panel tidak ada atau event target ada di dalam panel, jangan lakukan apa-apa.
        // `panelElement.contains(event.target)` akan true jika scroll terjadi di dalam panel.
        if (!panelElement || panelElement.contains(event.target)) {
            return;
        }

        // Jika scroll terjadi di luar panel, tutup panelnya.
        op.current.hide();
    }, []); // dependensi kosong karena op.current tidak memicu re-render

    const onShow = () => {
        window.addEventListener('scroll', handleScroll, true);

        const panelElement = op.current?.getElement();

        if (panelElement) {
            resizeObserverRef.current = new ResizeObserver(() => {
                window.requestAnimationFrame(() => {
                    if (op.current && op.current.align) {
                        op.current.align();
                    }
                });
            });

            resizeObserverRef.current.observe(panelElement);
        }
    };

    const onHide = () => {
        window.removeEventListener('scroll', handleScroll, true);

        // Bersihkan observer ketika panel ditutup agar tidak membebani memori
        if (resizeObserverRef.current) {
            resizeObserverRef.current.disconnect();
            resizeObserverRef.current = null;
        }
    };
    // ---------------------------------------------


    const handleRowSelect = useCallback(
        (e) => {
            const newSelection = e.data;
            setSelectedItem(newSelection);
            setSelectedData(newSelection);
            onChange({ value: newSelection });
            op.current?.hide();
        },
        [setSelectedData, onChange]
    );

    const handleDropdownChange = useCallback(
        (e) => {
            const newValue = e.value;
            setSelectedItem(newValue);
            setSelectedData(newValue);
            onChange({ value: newValue });
        },
        [setSelectedData, onChange]
    );

    const onPage = useCallback(
        (e) => {
            setLazyState({ ...lazyState, first: e.first, rows: e.rows, page: e.page + 1 });
        },
        [lazyState, setLazyState]
    );

    const onSort = useCallback(
        (e) => {
            const sortOrder = e.sortOrder === 1 ? 'asc' : 'desc';
            setLazyState({ ...lazyState, sortField: e.sortField, sortOrder });
        },
        [lazyState, setLazyState]
    );

    const onFilter = useCallback(
        (e) => {
            setLazyState({ ...lazyState, first: 0, page: 0, filters: e.filters });
        },
        [lazyState, setLazyState]
    );

    const selectedValueTemplate = useCallback(
        (option, props) => {
            if (!option) {
                return <span>{props?.placeholder || 'Pilih data'}</span>;
            }
            return <span>{option.displayLabel || getDisplayLabel(option, valueLabel)}</span>;
        },
        [valueLabel]
    );

    const dropdownOptions = useMemo(() => (selectedItem ? [selectedItem] : []), [selectedItem]);

    const dataTableProps = {
        value: dataWithDisplayLabel,
        paginator: true,
        rows: isSmartMode ? lazyState?.rows : lazyStateProp?.rows || 10,
        rowsPerPageOptions: useRowsPerPage ? rowsPerPageOptions : undefined,
        filterDisplay: 'row',
        selectionMode: 'single',
        removableSort: true,
        scrollable: true,
        scrollHeight,
        className: 'p-datatable-sm p-datatable-gridlines',
        selection: selectedItem,
        dataKey,
        onRowClick: handleRowSelect,
        loading
    };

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
            onFilter: onFilter
        });
    }

    return (
        <>
            <Dropdown
                value={selectedItem}
                options={dropdownOptions}
                onChange={handleDropdownChange}
                onClick={(e) => op.current.toggle(e)}
                valueTemplate={selectedValueTemplate}
                optionLabel="displayLabel"
                placeholder={placeholder || 'Pilih data'}
                showClear
                className="w-full z-1"
                style={{ zIndex: '0' }}
                panelStyle={{ display: 'none' }}
                {...rest}
            />

            <OverlayPanel
                ref={op}
                dismissable
                style={{ width: 'auto' }}
                onShow={onShow}
                onHide={onHide}
                pt={{
                    content: {
                        style: {
                            padding: '1rem'
                        }
                    }
                }}
            >
                <div style={{ minWidth: '500px' }}>
                    <DataTable {...dataTableProps} className={useSingleFilter ? 'single-filter-table' : ''}>
                        {columns.map((col) => (
                            <Column key={col.field} {...col} filter={col.filter !== false} sortable={col.sortable !== false} showFilterMatchModes={!useSingleFilter}
                                filterMatchMode={useSingleFilter ? 'contains' : (col.filterMatchMode || 'contains')}
                            />
                        ))}
                    </DataTable>
                </div>
            </OverlayPanel>

            {/* Bagian <style> tidak berubah */}
            {useSingleFilter ? (
                <style>
                    {`
                          .single-filter-table .p-column-filter-menu-button { display: none !important; }
                          .single-filter-table .p-column-filter-element { width: 100% !important; }
                          .single-filter-table .p-column-filter { width: 100% !important; box-sizing: border-box; }
                          .single-filter-table .p-datatable-thead > tr > th,
                          .single-filter-table .p-datatable-tbody > tr > td { padding: 7px 8px !important; font-size: 1rem; }
                          .single-filter-table .p-datatable-thead > tr > th { background: var(--surface-card, #1e1e1e); font-weight: 600; }
                          .single-filter-table .p-datatable-tbody > tr:hover { background: var(--surface-hover); }
                    `}
                </style>
            ) : (
                <style>
                    {`
                          .p-column-filter-element { width: 100% !important; }
                          .p-column-filter { width: 100% !important; box-sizing: border-box; }
                          .p-datatable-thead > tr > th,
                          .p-datatable-tbody > tr > td { padding: 7px 8px !important; font-size: 1rem; }
                          .p-datatable-thead > tr > th { background: var(--surface-card, #1e1e1e); font-weight: 600; }
                          .p-datatable-tbody > tr:hover { background: var(--surface-hover); }
                    `}
                </style>
            )}
        </>
    );
};

// PropTypes tidak berubah
DataGridDropdown.propTypes = {
    useSingleFilter: PropTypes.bool,
    placeholder: PropTypes.string,
    reduxSelector: PropTypes.func,
    fetchDataAction: PropTypes.func,
    setLazyStateAction: PropTypes.func,
    dataDummy: PropTypes.array,
    lazyState: PropTypes.object,
    loading: PropTypes.bool,
    totalRecords: PropTypes.number,
    setLazyState: PropTypes.func,
    columns: PropTypes.arrayOf(PropTypes.object).isRequired,
    valueLabel: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]).isRequired,
    selectedData: PropTypes.any,
    setSelectedData: PropTypes.func,
    onChange: PropTypes.func,
    rowsPerPageOptions: PropTypes.arrayOf(PropTypes.number),
    scrollHeight: PropTypes.string,
    useRowsPerPage: PropTypes.bool,
};

export default DataGridDropdown;