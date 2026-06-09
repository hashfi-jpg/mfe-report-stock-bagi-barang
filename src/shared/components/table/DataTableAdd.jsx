import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import PropTypes from 'prop-types';
import {DataTable} from 'primereact/datatable';
import {Column} from 'primereact/column';
import {Button} from 'primereact/button';
import {Paginator} from 'primereact/paginator';
import {Checkbox} from 'primereact/checkbox';
import {Calendar} from 'primereact/calendar';
import {InputText} from 'primereact/inputtext';
import {OverlayPanel} from 'primereact/overlaypanel';
import TableIcon from '../../icons/TableIcon';
import {getSortOrder, useDataTableAdd} from '../../hooks/useDataTableAdd';
import {Chips} from 'primereact/chips';
import {FilterMatchMode, FilterService} from 'primereact/api';
import {InputNumber} from 'primereact/inputnumber';
import {CalendarIconDataTable} from "../../icons/CalendarIconDataTable";

// --- CUSTOM FILTER SERVICE REGISTRATION FOR NON-LAZY MODE ---[cite: 1]

const safeDate = (val) => {
    if (!val) return null;
    if (val instanceof Date) return val;
    const isoFormat = typeof val === 'string' ? val.replace(' ', 'T') : val;
    const parsed = new Date(isoFormat);
    return isNaN(parsed.getTime()) ? null : parsed;
};

// 1. Exclude Mode
FilterService.register('exclude', (value, filter) => {
    if (filter === undefined || filter === null || filter.length === 0) return true;
    if (value === undefined || value === null) return true;
    return !filter.some(item => String(item).toLowerCase() === String(value).toLowerCase());
});

// 2. Custom Between
FilterService.register(FilterMatchMode.BETWEEN, (value, filter) => {
    if (filter === undefined || filter === null || filter.length === 0) return true;

    const [min, max] = filter;
    if (min === null && max === null) return true;
    if (value === undefined || value === null) return false;

    if (typeof value === 'number' || typeof min === 'number' || typeof max === 'number') {
        const valMin = min !== null && min !== '' && !isNaN(Number(min)) ? Number(min) : -Infinity;
        const valMax = max !== null && max !== '' && !isNaN(Number(max)) ? Number(max) : Infinity;
        return Number(value) >= valMin && Number(value) <= valMax;
    }

    const dataDate = safeDate(value);
    if (dataDate) {
        const minDate = min ? safeDate(min) : new Date(-8640000000000000);
        let maxDate = max ? safeDate(max) : new Date(8640000000000000);

        if (max && typeof max === 'string' && max.length <= 10) {
            maxDate.setHours(23, 59, 59, 999);
        }
        return dataDate.getTime() >= minDate.getTime() && dataDate.getTime() <= maxDate.getTime();
    }
    return true;
});

// 3. Modifikasi Filter Tanggal
FilterService.register(FilterMatchMode.DATE_IS, (value, filter) => {
    if (filter === undefined || filter === null) return true;
    if (value === undefined || value === null) return false;
    const dataDate = safeDate(value);
    const filterDate = safeDate(filter);
    if (!dataDate || !filterDate) return false;

    const filterHasTime = typeof filter === 'string' && filter.includes(':');
    if (filterHasTime || filterDate.getHours() > 0 || filterDate.getMinutes() > 0 || filterDate.getSeconds() > 0) {
        return Math.floor(dataDate.getTime() / 1000) === Math.floor(filterDate.getTime() / 1000);
    }
    return dataDate.toDateString() === filterDate.toDateString();
});

FilterService.register(FilterMatchMode.DATE_IS_NOT, (value, filter) => {
    if (filter === undefined || filter === null) return true;
    if (value === undefined || value === null) return true;
    const dataDate = safeDate(value);
    const filterDate = safeDate(filter);
    if (!dataDate || !filterDate) return true;

    const filterHasTime = typeof filter === 'string' && filter.includes(':');
    if (filterHasTime || filterDate.getHours() > 0 || filterDate.getMinutes() > 0 || filterDate.getSeconds() > 0) {
        return Math.floor(dataDate.getTime() / 1000) !== Math.floor(filterDate.getTime() / 1000);
    }
    return dataDate.toDateString() !== filterDate.toDateString();
});

FilterService.register(FilterMatchMode.DATE_BEFORE, (value, filter) => {
    if (filter === undefined || filter === null) return true;
    if (value === undefined || value === null) return false;
    const dataDate = safeDate(value);
    const filterDate = safeDate(filter);
    if (!dataDate || !filterDate) return false;
    return dataDate.getTime() < filterDate.getTime();
});

FilterService.register(FilterMatchMode.DATE_AFTER, (value, filter) => {
    if (filter === undefined || filter === null) return true;
    if (value === undefined || value === null) return false;
    const dataDate = safeDate(value);
    const filterDate = safeDate(filter);
    if (!dataDate || !filterDate) return false;
    return dataDate.getTime() > filterDate.getTime();
});


export const getNumberFilterOptions = () => [
    { label: 'Equals', value: FilterMatchMode.EQUALS },
    { label: 'Not Equals', value: FilterMatchMode.NOT_EQUALS },
    { label: 'Less Than', value: FilterMatchMode.LESS_THAN },
    { label: 'Greater Than', value: FilterMatchMode.GREATER_THAN },
    { label: 'Less Than or Equal', value: FilterMatchMode.LESS_THAN_OR_EQUAL_TO },
    { label: 'Greater Than or Equal', value: FilterMatchMode.GREATER_THAN_OR_EQUAL_TO },
    { label: 'Between', value: FilterMatchMode.BETWEEN },
];

export const getDateFilterOptions = () => [
    { label: 'Date Is', value: FilterMatchMode.DATE_IS },
    { label: 'Date Is Not', value: FilterMatchMode.DATE_IS_NOT },
    { label: 'Date After', value: FilterMatchMode.DATE_AFTER },
    { label: 'Date Before', value: FilterMatchMode.DATE_BEFORE },
    { label: 'Between', value: FilterMatchMode.BETWEEN },
];

export const TableHeader = React.memo(({
                                           title,
                                           canCreate,
                                           canDelete,
                                           editMode,
                                           createNewData,
                                           onDeleteSelected,
                                           handleAdd,
                                           selectedItems,
                                           additionalButton,
                                           op,
                                           showSelection
                                       }) => (
    <div className="flex flex-wrap align-items-center justify-content-between gap-2">
        <span className="text-xl text-primary font-bold">{title}</span>
        <div className="flex justify-content-end gap-2" style={{transform: 'scale(0.8)'}}>
            {canCreate && <Button label="Add" icon="pi pi-plus" severity="info" disabled={editMode || createNewData}
                                  onClick={handleAdd}/>}
            {additionalButton}
            {canDelete && showSelection && <Button label="Delete" icon="pi pi-trash" severity="danger"
                                                   disabled={!selectedItems?.length || editMode || createNewData}
                                                   onClick={onDeleteSelected}/>}
            <Button icon={<TableIcon/>} className="p-button-rounded p-button-text" onClick={(e) => op.current.toggle(e)}
                    aria-label="Toggle Column Selector" disabled={editMode || createNewData}/>
        </div>
        <hr style={{width: '100%', borderColor: 'var(--primary-color)'}}/>
    </div>
));

export const GoToPageInput = ({first, rows, totalRecords, onPageChange, disabled}) => {
    const pageCount = Math.ceil(totalRecords / rows) || 1;
    const currentPage = Math.floor(first / rows) + 1;
    const [pageInput, setPageInput] = useState(currentPage);

    useEffect(() => {
        setPageInput(currentPage);
    }, [currentPage]);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            const rawValue = parseInt(e.target.value, 10);
            let newPage = isNaN(rawValue) ? 1 : rawValue;
            if (newPage < 1) newPage = 1;
            if (newPage > pageCount) newPage = pageCount;

            const newFirst = (newPage - 1) * rows;

            if (onPageChange) {
                onPageChange({
                    first: newFirst,
                    rows: rows,
                    page: newPage - 1,
                    pageCount: pageCount
                });
            }
            setPageInput(newPage);
        }
    };

    return (
        <div className="flex align-items-center gap-2 ml-4 text-color-secondary"
             style={{borderLeft: '1px solid var(--surface-border)', paddingLeft: '1rem'}}>
            <span className="text-sm">Go to page:</span>

            <InputNumber disabled={disabled} value={pageInput} onValueChange={(e) => setPageInput(e.value)}
                         onKeyDown={handleKeyDown} min={1} max={pageCount} useGrouping={false} allowEmpty={true}
                         inputClassName="text-center" inputStyle={{width: '3.5rem'}}/>

            <span className="text-sm">/ {pageCount}</span>
        </div>
    );
};

const DateRangeFilter = ({
                             value,
                             filterCallback,
                             showConfigurableTime = false,
                             showTime: initialShowTime = false,
                             showSeconds: initialShowSeconds = false
                         }) => {
    const startRef = useRef(null);
    const endRef = useRef(null);

    const parseDateFromState = (val) => {
        if (!val) return null;
        const isoFormat = val.replace(' ', 'T');
        const parsed = new Date(isoFormat);
        return isNaN(parsed.getTime()) ? null : parsed;
    };

    const getRawValues = (val) => {
        if (Array.isArray(val)) return val;
        if (typeof val === 'string') {
            if (val.includes(',')) return val.split(',');
            if (val.includes('|')) return val.split('|');
            return [val, null];
        }
        return [null, null];
    };

    const [withTime, setWithTime] = useState(() => {
        const raw = getRawValues(value);
        if (raw[0] && typeof raw[0] === 'string') return raw[0].length > 10;
        return initialShowTime;
    });

    const [withSeconds, setWithSeconds] = useState(() => {
        const raw = getRawValues(value);
        if (raw[0] && typeof raw[0] === 'string') return raw[0].length > 16;
        return initialShowSeconds;
    });

    useEffect(() => { setWithTime(initialShowTime); }, [initialShowTime]);
    useEffect(() => { setWithSeconds(initialShowSeconds); }, [initialShowSeconds]);

    // Sinkronisasi Calendar Visual dengan Perubahan Filter Luar
    const [localDates, setLocalDates] = useState(() => getRawValues(value).map(parseDateFromState));
    useEffect(() => {
        setLocalDates(getRawValues(value).map(parseDateFromState));
    }, [value]);

    const [start, end] = localDates;

    const formatDateForApi = (date, useTime, useSeconds) => {
        if (!date) return null;
        const pad = (n) => String(n).padStart(2, '0');

        let str = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

        if (useTime) {
            str += ` ${pad(date.getHours())}:${pad(date.getMinutes())}`;
            if (useSeconds) {
                str += `:${pad(date.getSeconds())}`;
            }
        }
        return str;
    };

    let placeholderFormat = 'DD-MM-YYYY';
    let maskFormat = '99-99-9999';

    if (withTime) {
        placeholderFormat += ' HH:mm';
        maskFormat += ' 99:99';
        if (withSeconds) {
            placeholderFormat += ':ss';
            maskFormat += ':99';
        }
    }

    const handleDateChange = (event, type) => {
        let newDate = event.value;
        const rawValue = event.target.value || '';

        if ((newDate === null || isNaN(newDate)) && rawValue.length === maskFormat.length) {
            const parts = rawValue.match(/(\d+)/g);
            if (parts && parts.length >= 3) {
                const correctedDate = new Date(
                    parseInt(parts[2]),
                    parseInt(parts[1]) - 1,
                    parseInt(parts[0]),
                    parseInt(parts[3] || 0),
                    parseInt(parts[4] || 0),
                    parseInt(parts[5] || 0)
                );
                if (!isNaN(correctedDate.getTime())) {
                    newDate = correctedDate;
                }
            }
        }

        const currentStart = localDates[0];
        const currentEnd = localDates[1];

        let nextStart = currentStart;
        let nextEnd = currentEnd;

        if (type === 'start') nextStart = newDate;
        if (type === 'end') nextEnd = newDate;

        setLocalDates([nextStart, nextEnd]);

        const formattedStart = formatDateForApi(nextStart, withTime, withSeconds);
        const formattedEnd = formatDateForApi(nextEnd, withTime, withSeconds);

        filterCallback([formattedStart, formattedEnd]);
    };

    const handleOptionChange = (newWithTime, newWithSeconds) => {
        setWithTime(newWithTime);
        setWithSeconds(newWithSeconds);
    };

    const applyFilter = (refToClose) => {
        const formattedStart = formatDateForApi(start, withTime, withSeconds);
        const formattedEnd = formatDateForApi(end, withTime, withSeconds);

        if (!formattedStart && !formattedEnd) {
            filterCallback(null);
        } else {
            filterCallback([formattedStart, formattedEnd]);
        }

        if (refToClose && refToClose.current) {
            refToClose.current.hide();
        }
    };


    const clearFilter = (refToClose) => {
        setLocalDates([null, null]);
        filterCallback(null);

        setWithTime(initialShowTime);
        setWithSeconds(initialShowSeconds);

        if (refToClose && refToClose.current) {
            refToClose.current.hide();
        }
    };

    const footerTemplate = (ref, type) => (
        <div className="flex align-items-center justify-content-between p-2 border-top-1 surface-border">
            <Button
                label="Now"
                icon="pi pi-clock"
                className="p-button-text p-button-sm"
                onClick={() => {
                    handleDateChange({value: new Date(), target: {value: ''}}, type);
                }}
            />
            <div className="flex gap-2">
                <Button label="Clear" icon="pi pi-times" className="p-button-text p-button-secondary p-button-sm"
                        onClick={() => clearFilter(ref)}/>
                <Button label="Apply" icon="pi pi-check" className="p-button-sm" onClick={() => applyFilter(ref)}/>
            </div>
        </div>
    );

    return (
        <div className="flex flex-column gap-2 mt-2" style={{minWidth: '320px'}}>
            {showConfigurableTime && (
                <div className="flex align-items-center gap-3 px-1 mb-2">
                    <div className="flex align-items-center">
                        <Checkbox inputId="cb-time" checked={withTime}
                                  onChange={(e) => handleOptionChange(e.checked, e.checked ? withSeconds : false)}/>
                        <label htmlFor="cb-time" className="ml-2 text-sm cursor-pointer">
                            With Time
                        </label>
                    </div>

                    {withTime && (
                        <div className="flex align-items-center">
                            <Checkbox inputId="cb-seconds" checked={withSeconds}
                                      onChange={(e) => handleOptionChange(true, e.checked)}/>
                            <label htmlFor="cb-seconds" className="ml-2 text-sm cursor-pointer">
                                Seconds
                            </label>
                        </div>
                    )}
                </div>
            )}

            <label className="font-semibold text-sm">Start Date</label>
            <Calendar
                icon={CalendarIconDataTable}
                ref={startRef}
                value={start}
                maxDate={end || undefined}
                onChange={(e) => handleDateChange(e, 'start')}
                dateFormat="dd-mm-yy"
                showTime={withTime}
                showSeconds={withSeconds}
                hourFormat="24"
                placeholder={`Start (${placeholderFormat})`}
                showIcon={true}
                showOnFocus={false}
                touchUI={false}
                mask={maskFormat}
                keepInvalid={true}
                appendTo={document.body}
                panelClassName="datepicker-caption-start"
                footerTemplate={() => footerTemplate(startRef, 'start')}
                className="w-full"
                inputClassName="p-inputtext-sm"
                hideOnDateTimeSelect={false}
            />

            <label className="font-semibold text-sm mt-2">End Date</label>
            <Calendar
                icon={CalendarIconDataTable}
                ref={endRef}
                value={end}
                minDate={start || undefined}
                onChange={(e) => handleDateChange(e, 'end')}
                dateFormat="dd-mm-yy"
                showTime={withTime}
                showSeconds={withSeconds}
                hourFormat="24"
                placeholder={`End (${placeholderFormat})`}
                showIcon={true}
                showOnFocus={false}
                touchUI={false}
                mask={maskFormat}
                keepInvalid={true}
                appendTo={document.body}
                panelClassName="datepicker-caption-end"
                footerTemplate={() => footerTemplate(endRef, 'end')}
                className="w-full"
                inputClassName="p-inputtext-sm"
                hideOnDateTimeSelect={false}
            />
        </div>
    );
};

// --- KOMPONEN FILTER WRAPPER UNTUK AUTO-CORRECTION VALUE KETIKA MATCHMODE BERUBAH ---

const NumberFilter = ({ options, column }) => {
    const matchMode = options.filterModel?.matchMode || FilterMatchMode.EQUALS;
    const isBetween = matchMode === FilterMatchMode.BETWEEN;
    const isFloat = column?.filterType === 'float';
    const fractionProps = isFloat ? { minFractionDigits: 0, maxFractionDigits: 10 } : {};

    useEffect(() => {
        if (options.value !== null && options.value !== undefined && options.value !== '') {
            if (isBetween && !Array.isArray(options.value)) {
                options.filterCallback([options.value, null]);
            } else if (!isBetween && Array.isArray(options.value)) {
                options.filterCallback(options.value[0] !== undefined ? options.value[0] : null);
            }
        }
    }, [matchMode]); // Menyesuaikan value otomatis ketika dropdown Mode berubah

    if (isBetween) {
        const valArray = Array.isArray(options.value) ? options.value : [options.value, null];
        const [min, max] = valArray;
        return (
            <div className="flex align-items-center gap-2">
                <InputNumber
                    value={min !== undefined ? min : null}
                    onValueChange={(e) => options.filterCallback([e.value, max])}
                    placeholder="Min"
                    className="w-full"
                    {...fractionProps}
                />
                <span className="font-bold text-color-secondary">-</span>
                <InputNumber
                    value={max !== undefined ? max : null}
                    onValueChange={(e) => options.filterCallback([min, e.value])}
                    placeholder="Max"
                    className="w-full"
                    {...fractionProps}
                />
            </div>
        );
    }

    const singleValue = Array.isArray(options.value) ? (options.value[0] !== undefined ? options.value[0] : null) : options.value;
    return (
        <InputNumber
            value={singleValue !== undefined && singleValue !== null ? singleValue : null}
            onValueChange={(e) => options.filterCallback(e.value)}
            placeholder="Search..."
            className="w-full"
            {...fractionProps}
        />
    );
};

const DateTimeFilter = ({ options, column }) => {
    const matchMode = options.filterModel?.matchMode || FilterMatchMode.DATE_IS;
    const isDateTime = column.filterType === 'datetime';
    const isBetween = matchMode === FilterMatchMode.BETWEEN;

    useEffect(() => {
        if (options.value !== null && options.value !== undefined && options.value !== '') {
            if (isBetween && !Array.isArray(options.value)) {
                let arr = [options.value, null];
                if (typeof options.value === 'string') {
                    if (options.value.includes('|')) arr = options.value.split('|');
                    else if (options.value.includes(',')) arr = options.value.split(',');
                }
                options.filterCallback(arr);
            } else if (!isBetween) {
                if (Array.isArray(options.value)) {
                    options.filterCallback(options.value[0] || null);
                } else if (typeof options.value === 'string' && (options.value.includes('|') || options.value.includes(','))) {
                    options.filterCallback(options.value.split(/[,|]/)[0] || null);
                }
            }
        }
    }, [matchMode]);

    const defaultTimeConfig = {
        [FilterMatchMode.DATE_IS]: true,
        [FilterMatchMode.DATE_IS_NOT]: false,
        [FilterMatchMode.BETWEEN]: true,
        [FilterMatchMode.DATE_AFTER]: true,
        [FilterMatchMode.DATE_BEFORE]: false
    };

    const timeConfig = { ...defaultTimeConfig, ...(column.timeConfig || {}) };

    let useTime = false;
    if (isDateTime) {
        useTime = timeConfig[matchMode] !== undefined ? timeConfig[matchMode] : true;
    } else {
        useTime = column.showTime || false;
    }
    const useSeconds = column.showSeconds !== undefined ? column.showSeconds : useTime;

    if (isBetween) {
        return (
            <DateRangeFilter
                value={options.value}
                filterCallback={options.filterCallback}
                showConfigurableTime={column.showConfigurableTime}
                showTime={useTime}
                showSeconds={useSeconds}
            />
        );
    }

    let singleDateValue = options.value;
    if (Array.isArray(singleDateValue)) {
        singleDateValue = singleDateValue[0];
    } else if (typeof singleDateValue === 'string' && (singleDateValue.includes('|') || singleDateValue.includes(','))) {
        singleDateValue = singleDateValue.split(/[,|]/)[0];
    }

    if (typeof singleDateValue === 'string') {
        const parsed = new Date(singleDateValue.replace(' ', 'T'));
        singleDateValue = isNaN(parsed.getTime()) ? null : parsed;
    }

    return (
        <Calendar
            icon={CalendarIconDataTable}
            value={singleDateValue}
            onChange={(e) => {
                if (!e.value) {
                    options.filterCallback(null);
                    return;
                }

                const d = e.value;
                const pad = (n) => String(n).padStart(2, '0');
                let str = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

                if (useTime) {
                    str += ` ${pad(d.getHours())}:${pad(d.getMinutes())}`;
                    if (useSeconds) {
                        str += `:${pad(d.getSeconds())}`;
                    }
                }

                options.filterCallback(str);
            }}
            dateFormat="dd-mm-yy"
            showTime={useTime}
            showSeconds={useSeconds}
            hourFormat="24"
            showIcon={true}
            placeholder={useTime ? (useSeconds ? 'DD-MM-YYYY HH:mm:ss' : 'DD-MM-YYYY HH:mm') : 'DD-MM-YYYY'}
            mask={useTime ? (useSeconds ? '99-99-9999 99:99:99' : '99-99-9999 99:99') : '99-99-9999'}
            className="w-full"
        />
    );
};

const OneOfFilter = ({ options }) => {
    const stringMatchModes = [
        FilterMatchMode.STARTS_WITH, FilterMatchMode.CONTAINS,
        FilterMatchMode.NOT_CONTAINS, FilterMatchMode.ENDS_WITH,
        FilterMatchMode.EQUALS, FilterMatchMode.NOT_EQUALS
    ];
    const matchMode = options.filterModel?.matchMode;
    const isStringMode = stringMatchModes.includes(matchMode);

    useEffect(() => {
        if (options.value !== null && options.value !== undefined && options.value !== '') {
            if (isStringMode && Array.isArray(options.value)) {
                options.filterCallback(options.value.join(' '));
            } else if (!isStringMode && typeof options.value === 'string') {
                options.filterCallback(options.value.trim() ? [options.value] : []);
            }
        }
    }, [matchMode]);

    if (isStringMode) {
        const stringValue = Array.isArray(options.value) ? options.value.join(' ') : options.value;
        return (
            <InputText
                value={stringValue || ''}
                onChange={(e) => options.filterCallback(e.target.value)}
                placeholder="Search..."
            />
        );
    }

    const handlePaste = (e) => {
        const pasteData = e.clipboardData.getData('text');
        if (pasteData) {
            e.preventDefault();
            const newValues = pasteData
                .split(/[\n\r\t]+/)
                .map((val) => val.trim())
                .filter((val) => val !== '');

            if (newValues.length > 0) {
                const currentValues = Array.isArray(options.value) ? options.value : [];
                const mergedValues = [...new Set([...currentValues, ...newValues])];
                options.filterCallback(mergedValues);
            }
        }
    };

    const chipValue = Array.isArray(options.value) ? options.value : (options.value ? [options.value] : []);

    return (
        <Chips
            value={chipValue}
            onChange={(e) => options.filterCallback(e.value)}
            className="w-full"
            placeholder="Type & Enter..."
            allowDuplicate={false}
            separator="|"
            style={{ minWidth: '250px', maxWidth: '300px' }}
            onPaste={handlePaste}
            pt={{ input: { onPaste: handlePaste } }}
            inputProps={{ onPaste: handlePaste }}
        />
    );
};

TableHeader.propTypes = {
    title: PropTypes.string,
    canCreate: PropTypes.bool,
    canDelete: PropTypes.bool,
    editMode: PropTypes.bool,
    createNewData: PropTypes.bool,
    onDeleteSelected: PropTypes.func,
    handleAdd: PropTypes.func,
    selectedItems: PropTypes.array,
    additionalButton: PropTypes.node,
    op: PropTypes.object,
    showSelection: PropTypes.bool
};
TableHeader.displayName = 'TableHeader';

const ColumnSelector = React.memo(({visibleColumns, onToggle, onToggleAll}) => {
    const isAllVisible = useMemo(() => visibleColumns.every((col) => col.visible), [visibleColumns]);
    const isSomeVisible = useMemo(() => visibleColumns.some((col) => col.visible) && !isAllVisible, [visibleColumns, isAllVisible]);
    return (
        <div className="column-selector p-3">
            <div className="flex align-items-center mb-2">
                <Checkbox checked={isAllVisible} onChange={(e) => onToggleAll(e.checked)}
                          indeterminate={isSomeVisible}/>
                <p className="ml-2 font-bold">Show All</p>
            </div>
            <div className="separator" style={{borderBottom: '1px solid #dee2e6'}}></div>
            {visibleColumns.map((col) => (
                <div key={col.field} className="flex align-items-center my-2">
                    <Checkbox checked={col.visible} onChange={() => onToggle(col.field, !col.visible)}/>
                    <label className="ml-2" style={{cursor: 'pointer'}}>
                        {col.header}
                    </label>
                </div>
            ))}
        </div>
    );
});
ColumnSelector.propTypes = {
    visibleColumns: PropTypes.array.isRequired,
    onToggle: PropTypes.func.isRequired,
    onToggleAll: PropTypes.func.isRequired
};
ColumnSelector.displayName = 'ColumnSelector';

// --- Komponen Utama (Presentation) ---
const DataTableAdd = (props) => {
    const {
        title,
        value,
        loading,
        columns,
        selectedItems,
        setSelectedItems,
        useLazy = true,
        lazyState = {first: 0, rows: 10, page: 1, sortField: null, sortOrder: null, filters: {}},
        totalRecords = 0,
        onPage,
        onSort,
        onFilter,
        createNewData,
        setCreateNewData,
        onSaveNew,
        onSaveEdit,
        onDeleteSelected,
        handleCancelEditing,
        editMode,
        perPageAllowed = [10, 25, 50, 100],
        dataKey = 'id',
        canCreate = false,
        canDelete = false,
        additionalButton,
        useHeaderGrouping = false,
        showSelection = true,
        emptyDataModel = {},
        scrollHeight = 'calc(100vh - 425px)'
    } = props;

    const getMatchModeOptions = useCallback((column) => {
        const baseStringOptions = [
            { label: 'Contains', value: FilterMatchMode.CONTAINS },
            { label: 'Not Contains', value: FilterMatchMode.NOT_CONTAINS },
            { label: 'Equals', value: FilterMatchMode.EQUALS },
            { label: 'Not Equals', value: FilterMatchMode.NOT_EQUALS },
            { label: 'Starts With', value: FilterMatchMode.STARTS_WITH },
            { label: 'Ends With', value: FilterMatchMode.ENDS_WITH }
        ];

        if (column?.filterType === 'number' || column?.filterType === 'numeric' || column?.filterType === 'float') {
            return getNumberFilterOptions();
        }

        if (column?.filterType === 'date' || column?.filterType === 'datetime' || column?.filterType === 'dateRange') {
            return getDateFilterOptions();
        }

        if (column?.filterType === 'withOneOf') {
            return [
                ...baseStringOptions,
                { label: 'Is one of', value: FilterMatchMode.IN },
                { label: 'Is not one of', value: 'exclude' }
            ];
        }

        if (column?.filterType === 'onlyOneOf') {
            return [
                { label: 'Is one of', value: FilterMatchMode.IN },
                { label: 'Is not one of', value: 'exclude' }
            ];
        }

        return column?.filterMatchModeOptions || baseStringOptions;
    }, []);

    // --- Presentation-specific Callbacks ---
    const getFilterElement = useCallback((column) => {
        if (column.filterType === 'custom') return column.filterElement;

        if (column.filterType === 'number' || column.filterType === 'numeric' || column.filterType === 'float') {
            return (options) => <NumberFilter options={options} column={column} />;
        }

        if (column.filterType === 'withOneOf' || column.filterType === 'onlyOneOf') {
            return (options) => <OneOfFilter options={options} />;
        }

        if (column.filterType === 'dateRange') {
            return (options) => <DateRangeFilter value={options.value} filterCallback={options.filterCallback}
                                                 showConfigurableTime={column.showConfigurableTime}
                                                 showTime={column.showTime} showSeconds={column.showSeconds}/>;
        }

        if (column.filterType === 'boolean') return (options) => <Checkbox checked={options.value}
                                                                           onChange={(e) => options.filterCallback(e.checked)}/>;

        if (column.filterType === 'datetime' || column.filterType === 'date') {
            return (options) => <DateTimeFilter options={options} column={column} />;
        }

        return (options) => <InputText value={options.value || ''}
                                       onChange={(e) => options.filterCallback(e.target.value)}
                                       placeholder={`Search...`}/>;
    }, []);

    const dt = useRef(null);

    const {
        op,
        visibleColumns,
        isDisabled,
        displayData,
        filters,
        setFilters,
        handleColReorder,
        handleAdd,
        toggleColumnVisibility,
        toggleAllColumns,
        headerGroup,
        paginationTemplate,
        hideSelectBecauseHideAllColumn,
        clientFirst,
        clientRows,
        onClientPage
    } = useDataTableAdd({
        dt,
        columns,
        value,
        useLazy,
        lazyState,
        totalRecords,
        onPage,
        onSort,
        onFilter,
        createNewData,
        setCreateNewData,
        onSaveNew,
        onSaveEdit,
        editMode,
        perPageAllowed,
        emptyDataModel,
        useHeaderGrouping,
        showSelection,
        getFilterElement,
        getMatchModeOptions
    });

    const renderColumnBody = useCallback(
        (col, rowData, options) => {
            if (createNewData && options.rowIndex === 0) {
                if (col.field === 'actions') {
                    return (
                        <div className="flex gap-2">
                            <Button icon="pi pi-check" style={{color: 'var(--primary-color)'}}
                                    className="p-button-rounded p-button-text p-1" onClick={onSaveNew}/>
                            <Button
                                icon="pi pi-times"
                                style={{color: 'var(--primary-color)'}}
                                className="p-button-rounded p-button-text p-1"
                                onClick={() => {
                                    setCreateNewData(false);
                                    handleCancelEditing?.();
                                }}
                            />
                        </div>
                    );
                }
                return col.newform;
            }
            return col.body ? col.body(rowData) : rowData[col.field];
        },
        [createNewData, onSaveNew, setCreateNewData, handleCancelEditing]
    );

    return (
        <>
            <div className="card">
                <DataTable
                    ref={dt}
                    value={displayData}
                    dataKey={dataKey}
                    lazy={useLazy}
                    resizableColumns
                    paginator={true}
                    paginatorTemplate={!useLazy ? paginationTemplate : null}
                    first={useLazy ? lazyState?.first : clientFirst}
                    rows={useLazy ? lazyState?.rows : clientRows}
                    onPage={useLazy ? onPage : onClientPage}
                    footer={useLazy ? <Paginator template={paginationTemplate} first={lazyState?.first} rows={lazyState?.rows} totalRecords={totalRecords} onPageChange={onPage} /> : null}
                    totalRecords={useLazy ? totalRecords : value.length}
                    loading={loading}
                    selection={selectedItems}
                    onSelectionChange={(e) => !isDisabled && showSelection && setSelectedItems(e.value)}
                    onSort={useLazy ? onSort : undefined}
                    onFilter={useLazy ? onFilter : (e) => setFilters(e.filters)}
                    filters={useLazy ? lazyState?.filters : filters}
                    sortField={useLazy ? lazyState?.sortField : undefined}
                    sortOrder={useLazy ? getSortOrder(lazyState?.sortOrder) : undefined}
                    reorderableColumns={!useHeaderGrouping}
                    onColReorder={handleColReorder}
                    header={
                        <TableHeader
                            title={title}
                            canCreate={canCreate}
                            canDelete={canDelete}
                            editMode={editMode}
                            createNewData={createNewData}
                            onDeleteSelected={onDeleteSelected}
                            handleAdd={handleAdd}
                            additionalButton={additionalButton}
                            op={op}
                            selectedItems={selectedItems}
                            showSelection={showSelection}
                        />
                    }
                    headerColumnGroup={headerGroup}
                    selectionMode={showSelection ? 'checkbox' : null}
                    scrollable
                    scrollHeight={scrollHeight}
                    size="small"
                    removableSort
                    filterDisplay="menu"
                    columnResizeMode="expand"
                >
                    {showSelection && visibleColumns.some(col => col.visible) && (
                        <Column
                            selectionMode="multiple"
                            headerStyle={{ width: '3rem', zIndex: 4 }}
                            style={{zIndex: 3 }}
                            field="selection"
                            reorderable={false}
                            frozen={!useHeaderGrouping}
                        />
                    )}
                    {columns
                        .filter((col) => visibleColumns.find((vc) => vc.field === col.field)?.visible)
                        .map((col) => (
                            <Column
                                key={col.field}
                                field={col.field}
                                filterMatchModeOptions={getMatchModeOptions(col)}
                                filterMatchMode={col?.filterMatchMode}
                                header={useHeaderGrouping ? null : col.header}
                                maxConstraints={col.maxConstraints || 10}
                                headerStyle={
                                    useHeaderGrouping
                                        ? null
                                        : {
                                            color: 'var(--primary-color)',
                                            fontWeight: 'bold',
                                            ...(col.field === 'actions' ? { width: '8rem', textAlign: 'center', zIndex: 4 } : {})
                                        }
                                }
                                filter={!useHeaderGrouping && col.filter && !isDisabled}
                                filterElement={!useHeaderGrouping ? getFilterElement(col) : undefined}
                                sortable={!useHeaderGrouping && col.sortable && !isDisabled}
                                style={
                                    col.field === 'actions'
                                        ? { width: '8rem', textAlign: 'center', zIndex: 3 }
                                        : col.align
                                            ? { textAlign: col.align }
                                            : {}
                                }
                                frozen={col.field === 'actions'}
                                body={(rowData, options) => renderColumnBody(col, rowData, options)}
                                reorderable={!useHeaderGrouping && col.reorderable !== false}
                                showFilterMatchModes={col?.showFilterMatchModes !== null ? col?.showFilterMatchModes : true}
                            />
                        ))}
                </DataTable>
            </div>
            <OverlayPanel ref={op}>
                <ColumnSelector visibleColumns={visibleColumns} onToggle={toggleColumnVisibility}
                                onToggleAll={toggleAllColumns}/>
            </OverlayPanel>

            <style>
                {`
                /* --- CSS UTAMA DATATABLE --- */
                .p-column-header-content {
                    justify-content: ${hideSelectBecauseHideAllColumn ? 'center' : 'start'};
                    padding-left: ${hideSelectBecauseHideAllColumn ? '6px' : '5px'};
                }
                th.action-header-left .p-column-header-content {
                    justify-content: flex-start !important;
                }
                .p-datatable-wrapper > table > thead > tr > th {
                    background-color: var(--surface-50) !important; 
                    font-weight: bold;
                }
                .p-datatable-wrapper > table > thead > tr > th.p-highlight {
                    background-color: #FFFBEB !important; 
                    color: var(--primary-color) !important;
                }
                .p-datatable-wrapper > table > thead {
                    position: sticky;
                    top: 0;
                    z-index: 99 !important; 
                    }    
                .p-datatable-wrapper > table > thead > tr > th.p-frozen-column {
                z-index: 100 !important;
                }
                th.p-selection-column, 
                td.p-selection-column {
                    text-align: center !important;
                    padding-left: 0.5rem !important; 
                    padding-right: 0.5rem !important;
                    width: 3rem !important;
                    min-width: 3rem !important;
                    max-width: 3rem !important;
                }

                th.p-selection-column .p-column-header-content {
                    display: flex !important;
                    justify-content: center !important;
                    padding: 0 !important;
                    width: 100%;
                }
            
                .p-datatable-loading-overlay.p-component-overlay {
                    z-index: 1000;
                }
                
                .opacity-50 { opacity: 0.5; }
                .cursor-not-allowed { cursor: not-allowed; }
                
                .p-paginator-bottom {
                    padding: ${useLazy ? '0px' : '0.5rem 0.5rem'};
                }
                .p-datatable-footer { padding: 0px; }
                
                .p-paginator {
                    display: flex;
                    justify-content: space-between;
                    flex-wrap: wrap;
                }
                
                .p-paginator-prev { margin-left: 0px !important; }
                .p-paginator-first { margin-left: auto; }
                
                .p-overlaypanel .p-overlaypanel-content { padding: 0rem !important; }
            
                /* --- UPDATE CSS CHIPS --- */
                .p-chips .p-chips-multiple-container {
                    display: flex;
                    flex-wrap: wrap;       
                    align-items: center;
                    gap: 6px;              
                    padding: 6px 8px;      
                    height: auto;
                    width: 100%;
                    min-height: 38px;      
                }
            
                .p-chips-token { margin: 0 !important; }
            
                .p-chips-input-token {
                    margin: 0 !important;
                    padding: 0 !important;
                    flex: 1 1 auto; 
                }
                
                .p-chips-input-token input {
                    width: 100%;
                    min-width: 60px;
                    color: var(--text-color);
                }
            
                /* --- FAKE TOUCH UI --- */
                .datepicker-caption-start,
                .datepicker-caption-end {
                    position: fixed !important;
                    top: 50% !important;
                    left: 50% !important;
                    transform: translate(-50%, -50%) !important;
                    
                    display: flex !important;
                    flex-direction: column !important;
                    overflow: hidden !important;
                    border: 1px solid var(--surface-border) !important;
                    border-radius: var(--border-radius, 6px) !important;
                    z-index: 9999 !important; 
                    
                    background-color: var(--surface-0) !important; 
                    color: var(--text-color) !important;
            
                    box-shadow: 
                        0 11px 15px -7px rgba(0,0,0,0.2), 
                        0 24px 38px 3px rgba(0,0,0,0.14), 
                        0 9px 46px 8px rgba(0,0,0,0.12),
                        0 0 0 9999px var(--mask-bg, rgba(0, 0, 0, 0.4));
                    
                    width: auto !important;       
                    min-width: 320px !important;
                    max-width: 450px !important;
                }
            
                .datepicker-caption-start::before,
                .datepicker-caption-end::before {
                    display: block;
                    width: 100%;
                    padding: 1rem 0;
                    text-align: center;
                    font-weight: 700;
                    font-size: 1.15rem;
                    
                    color: var(--primary-color); 
                    background-color: var(--surface-0);
                    border-bottom: 1px solid var(--surface-border);
                    
                    flex-shrink: 0;
                    content: "Select Start";
                }
            
                .datepicker-caption-end::before {
                    content: "Select End";
                }
            
                .datepicker-caption-start .p-datepicker-header,
                .datepicker-caption-end .p-datepicker-header {
                    border-top-left-radius: 0 !important;
                    border-top-right-radius: 0 !important;
                    padding-top: 0.5rem !important;
                    
                    background-color: var(--surface-0) !important;
                    color: var(--text-color) !important;
                    
                    border-top: none !important;
                }
                
                .datepicker-caption-start .p-datepicker-header .p-datepicker-prev,
                .datepicker-caption-start .p-datepicker-header .p-datepicker-next,
                .datepicker-caption-end .p-datepicker-header .p-datepicker-prev,
                .datepicker-caption-end .p-datepicker-header .p-datepicker-next {
                    color: var(--text-color-secondary);
                }
            
                @media screen and (max-width: 768px) {
                    .datepicker-caption-start,
                    .datepicker-caption-end {
                        min-width: 90vw !important;
                        max-width: 95vw !important;
                    }
                }
                  
                .p-datepicker .p-timepicker {
                    padding-bottom: 10px;
                    background-color: var(--surface-0);
                }
                
                .p-datepicker .p-timepicker > div {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                }
                
                .p-datepicker .p-timepicker > div::after {
                    font-size: 0.75rem;       
                    color: var(--text-color-secondary);
                    margin-top: 4px;          
                    font-weight: 600;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                
                .p-datepicker .p-timepicker .p-hour-picker::after { content: "Hours"; }
                .p-datepicker .p-timepicker .p-minute-picker::after { content: "Mins"; }
                .p-datepicker .p-timepicker .p-second-picker::after { content: "Secs"; }
                
                .p-datepicker .p-timepicker .p-separator {
                    align-self: flex-start;
                    margin-top: 10px; 
                    color: var(--text-color-secondary);
                }
                
                .p-datepicker table td > span.p-highlight {
                    background-color: var(--primary-color) !important; 
                    color: var(--primary-color-text) !important;
                    font-weight: bold;
                    border-radius: 50%;             
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
                }
                
                .p-datepicker table td > span.p-highlight:hover {
                    filter: brightness(0.9); 
                    background-color: var(--primary-color) !important;
                }
                
                .p-datepicker table td.p-datepicker-today > span:not(.p-highlight) {
                    border: 1px solid var(--primary-color);
                    background-color: var(--surface-ground);
                    color: var(--primary-color);
                    font-weight: bold;
                }
                
                .p-datatable-wrapper::-webkit-scrollbar {
                    width: 6px; 
                    height: 6px;
                    background-color: transparent;
                }

                .p-datatable-wrapper::-webkit-scrollbar-track {
                    background: transparent;
                }

                .p-datatable-wrapper::-webkit-scrollbar-thumb {
                    background-color: var(--surface-300, #cbd5e1);
                    border-radius: 10px;
                }

                .p-datatable-wrapper:hover::-webkit-scrollbar {
                    width: 14px;
                    height: 14px;
                }

                .p-datatable-wrapper::-webkit-scrollbar-thumb:hover {
                    background-color: var(--primary-color, #94a3b8);
                }
                `}
            </style>
        </>
    );
};

DataTableAdd.propTypes = {
    title: PropTypes.string,
    value: PropTypes.array,
    loading: PropTypes.bool,
    columns: PropTypes.array.isRequired,
    selectedItems: PropTypes.array,
    setSelectedItems: PropTypes.func,
    useLazy: PropTypes.bool,
    lazyState: PropTypes.object,
    totalRecords: PropTypes.number,
    onPage: PropTypes.func,
    onSort: PropTypes.func,
    onFilter: PropTypes.func,
    createNewData: PropTypes.bool,
    setCreateNewData: PropTypes.func,
    onSaveNew: PropTypes.func,
    onSaveEdit: PropTypes.func,
    onDeleteSelected: PropTypes.func,
    handleCancelEditing: PropTypes.func,
    editMode: PropTypes.bool,
    perPageAllowed: PropTypes.array,
    emptyDataModel: PropTypes.object,
    dataKey: PropTypes.string,
    canCreate: PropTypes.bool,
    canDelete: PropTypes.bool,
    additionalButton: PropTypes.node,
    useHeaderGrouping: PropTypes.bool,
    showSelection: PropTypes.bool,
    scrollHeight: PropTypes.string
};

export default DataTableAdd;