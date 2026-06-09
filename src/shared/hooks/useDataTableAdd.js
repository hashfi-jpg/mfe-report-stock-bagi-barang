import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Column } from 'primereact/column';
import { ColumnGroup } from 'primereact/columngroup';
import { Row } from 'primereact/row';
import { Dropdown } from 'primereact/dropdown';
import { classNames } from 'primereact/utils';
import { Ripple } from 'primereact/ripple';
import PropTypes from 'prop-types';
import { GoToPageInput } from '../components/table/DataTableAdd';
import { FilterMatchMode } from 'primereact/api';

// --- Helper Functions (Internal to the Hook) ---[cite: 2]

const calculateMaxDepth = (columns, configMap) => {
    let maxDepth = 0;
    columns.forEach((col) => {
        const config = configMap[col.field] || {};
        if (config.subGroup) maxDepth = Math.max(maxDepth, 2);
        else if (config.group) maxDepth = Math.max(maxDepth, 1);
    });
    return maxDepth;
};

const calculateColSpanForGroup = (startIndex, rowIndex, headerText, hierarchy, visibleColumns, configMap) => {
    let colSpan = 0;
    for (let k = startIndex; k < visibleColumns.length; k++) {
        const nextConfig = configMap[visibleColumns[k].field] || {};
        const nextHierarchy = [nextConfig.group, nextConfig.subGroup].filter(Boolean);
        const nextHeaderText = rowIndex < nextHierarchy.length ? nextHierarchy[rowIndex] : nextConfig.header;
        const isSameParent = hierarchy.slice(0, rowIndex).every((h, p) => h === nextHierarchy[p]);

        if (isSameParent && headerText === nextHeaderText) {
            colSpan++;
        } else {
            break;
        }
    }
    return colSpan;
};

const markProcessedCells = (startRow, startCol, rowSpan, colSpan, processedMatrix) => {
    for (let r = 0; r < rowSpan; r++) {
        for (let c = 0; c < colSpan; c++) {
            processedMatrix[startRow + r][startCol + c] = true;
        }
    }
};

const createGroupHeaderColumn = (props) => {
    const { key, headerText, colSpan, rowSpan, isLeafNode, config, createNewData, editMode, getFilterElement, getMatchModeOptions } = props;
    const headerStyle = { color: 'var(--primary-color)', fontWeight: 'bold' };

    const isFrozen = config.field === 'actions' || config.frozen === true;

    return (
        <Column
            key={key}
            field={isLeafNode ? config.field : undefined}
            header={headerText}
            colSpan={colSpan}
            rowSpan={rowSpan}
            headerStyle={headerStyle}
            headerClassName={!isLeafNode ? 'center-group-header' : ''}
            sortable={isLeafNode && config.sortable && !createNewData && !editMode}
            sortField={config.sortable ? config.field : undefined}
            filter={isLeafNode && config.filter && !createNewData && !editMode}
            filterElement={isLeafNode && config.filter && getFilterElement ? getFilterElement(config) : undefined}

            filterMatchModeOptions={isLeafNode && getMatchModeOptions ? getMatchModeOptions(config) : undefined}
            filterMatchMode={isLeafNode ? config.filterMatchMode : undefined}
            showFilterMatchModes={isLeafNode ? (config.showFilterMatchModes !== null ? config.showFilterMatchModes : true) : undefined}

            frozen={isFrozen}
            alignFrozen={config.alignFrozen || 'left'}
        />
    );
};

const buildHeaderRows = (visibleColumns, configMap, numRows, { createNewData, editMode, getFilterElement, getMatchModeOptions }) => {
    const rows = Array.from({ length: numRows }, () => []);
    const processed = Array.from({ length: numRows }, () => Array(visibleColumns.length).fill(false));

    for (let j = 0; j < numRows; j++) {
        for (let i = 0; i < visibleColumns.length; i++) {
            if (processed[j][i]) continue;

            const config = configMap[visibleColumns[i].field] || {};
            const hierarchy = [config.group, config.subGroup].filter(Boolean);
            const isLeafNode = j >= hierarchy.length;
            const headerText = isLeafNode ? config.header : hierarchy[j];

            const colSpan = calculateColSpanForGroup(i, j, headerText, hierarchy, visibleColumns, configMap);
            const rowSpan = isLeafNode ? numRows - j : 1;

            rows[j].push(
                createGroupHeaderColumn({
                    key: `${headerText}-${j}-${i}`,
                    headerText,
                    colSpan,
                    rowSpan,
                    isLeafNode,
                    config,
                    createNewData,
                    editMode,
                    getFilterElement,
                    getMatchModeOptions
                })
            );
            markProcessedCells(j, i, rowSpan, colSpan, processed);
        }
    }
    return rows;
};

// --- Helper Component (Internal to the Hook) ---
const PaginationLink = React.memo(({ options, label, isDisabled }) => (
    <button type="button" className={classNames(options.className, 'border-round', { 'p-disabled': isDisabled })} onClick={options.onClick} disabled={options.disabled || isDisabled}>
        <span className="p-3">{label}</span>
        <Ripple />
    </button>
));
PaginationLink.propTypes = {
    options: PropTypes.object,
    label: PropTypes.string,
    isDisabled: PropTypes.bool
};
PaginationLink.displayName = 'PaginationLink';

// --- Exported Helper Function ---
export const getSortOrder = (order) => {
    if (order === 'asc') return 1;
    if (order === 'desc') return -1;
    return null;
};

// --- The Custom Hook ---
export const useDataTableAdd = ({
                                    dt,
                                    columns,
                                    value,
                                    useLazy,
                                    lazyState,
                                    totalRecords,
                                    onPage,
                                    createNewData,
                                    setCreateNewData,
                                    onSaveNew,
                                    onSaveEdit,
                                    editMode,
                                    emptyDataModel,
                                    perPageAllowed,
                                    useHeaderGrouping,
                                    showSelection,
                                    getFilterElement,
                                    getMatchModeOptions
                                }) => {
    const op = useRef(null);
    const [visibleColumns, setVisibleColumns] = useState(() =>
        columns.map((col) => ({
            field: col.field,
            header: col.header,
            visible: col.visible !== false
        }))
    );
    const isDisabled = editMode || createNewData;

    const [clientFirst, setClientFirst] = useState(0);
    const [clientRows, setClientRows] = useState(perPageAllowed && perPageAllowed.length > 0 ? perPageAllowed[0] : 10);

    const onClientPage = (event) => {
        setClientFirst(event.first);
        setClientRows(event.rows);
    };

    // --- State for Non-Lazy Mode ---
    const initialFilters = useMemo(() => {
        return columns.reduce((acc, col) => {
            if (col.filter) {
                // AUTO-DETECT DEFAULT MATCH MODE BIAR NON-LAZY AMAN
                let defaultMatchMode = col.filterMatchMode || FilterMatchMode.CONTAINS;

                if (!col.filterMatchMode) {
                    if (col.filterType === 'number' || col.filterType === 'numeric' || col.filterType === 'float') {
                        defaultMatchMode = FilterMatchMode.EQUALS;
                    }
                    if (col.filterType === 'date' || col.filterType === 'datetime' || col.filterType === 'dateRange') {
                        defaultMatchMode = FilterMatchMode.DATE_IS;
                    }
                }

                acc[col.field] = { value: null, matchMode: defaultMatchMode };
            }
            return acc;
        }, {});
    }, [columns]);
    const [filters, setFilters] = useState(initialFilters);

    // --- Callbacks and Effects ---
    const handleColReorder = useCallback(
        (e) => {
            const reorderedVisibleConfigs = e.columns.map((element) => visibleColumns.find((config) => config.field === element.props.field)).filter(Boolean);
            const hiddenConfigs = visibleColumns.filter((config) => !config.visible);
            setVisibleColumns([...reorderedVisibleConfigs, ...hiddenConfigs]);
        },
        [visibleColumns]
    );

    const focusFirstInput = useCallback(() => {
        setTimeout(() => {
            const firstInput = document.querySelector('.p-datatable-tbody tr:first-child .p-inputtext .p-dropdown');
            firstInput?.focus();
            firstInput?.select();
        }, 100);
    }, []);

    const handleAdd = useCallback(() => {
        dt?.current?.reset();
        setCreateNewData(true);
        if (useLazy) {
            if (lazyState && lazyState.first !== 0) {
                onPage?.({ first: 0, rows: lazyState.rows, page: 1 });
            }
        } else {
            // Reset client page to 0 on Add
            setClientFirst(0);
        }
        focusFirstInput();
        // setVisibleColumns((prev) => prev.map((col) => ({ ...col, visible: true })));
    }, [setCreateNewData, lazyState, onPage, focusFirstInput]);

    const handleCtrlEnter = useCallback(async () => {
        if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
        }

        await new Promise((resolve) => setTimeout(resolve, 50));

        if (editMode) {
            onSaveEdit?.();
        } else if (createNewData) {
            await onSaveNew?.();
            setCreateNewData(true);
            if (useLazy) {
                if (lazyState && lazyState.first !== 0) {
                    onPage?.({ first: 0, rows: lazyState.rows });
                }
            } else {
                setClientFirst(0);
            }
            focusFirstInput();
        }
    }, [editMode, createNewData, onSaveEdit, onSaveNew, setCreateNewData, lazyState, onPage, focusFirstInput]);

    const handleTabNavigation = useCallback((e) => {
        const inputs = Array.from(document.querySelectorAll(`.p-datatable-tbody tr:first-child .p-inputtext:not([disabled]) .p-dropdown:not([disabled]) .p-checkbox:not([disabled])`));
        const currentIndex = inputs.indexOf(document.activeElement);
        if (currentIndex === -1) return;
        e.preventDefault();
        const nextIndex = e.shiftKey ? currentIndex - 1 : currentIndex + 1;
        if (nextIndex >= 0 && nextIndex < inputs.length) {
            inputs[nextIndex].focus();
            if (typeof inputs[nextIndex].select === 'function') {
                inputs[nextIndex].select();
            }
        }
    }, []);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                handleCtrlEnter();
            } else if (e.key === 'Tab' && createNewData) {
                handleTabNavigation(e);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [createNewData, handleCtrlEnter, handleTabNavigation]);

    const [hideSelectBecauseHideAllColumn, setHideSelectBecauseHideAllColumn] = useState(true);

    const toggleColumnVisibility = useCallback((field, checked) => {
        setVisibleColumns((prev) => prev.map((col) => (col.field === field ? { ...col, visible: checked } : col)));
    }, []);

    const toggleAllColumns = useCallback((checked) => {
        setHideSelectBecauseHideAllColumn(checked);
        setVisibleColumns((prev) => prev.map((col) => ({ ...col, visible: checked })));
    }, []);

    // --- Memoized Derived State and Templates ---
    const displayData = useMemo(() => (createNewData ? [emptyDataModel, ...value] : value), [createNewData, emptyDataModel, value]);

    const headerGroup = useMemo(() => {
        if (!useHeaderGrouping) return null;
        const currentVisibleColumns = columns.filter((col) => visibleColumns.find((vc) => vc.field === col.field)?.visible);
        if (currentVisibleColumns.length === 0) return null;
        const originalColumnConfig = columns.reduce((acc, col) => ({ ...acc, [col.field]: col }), {});
        const maxDepth = calculateMaxDepth(currentVisibleColumns, originalColumnConfig);
        if (maxDepth === 0) return null;
        const numRows = maxDepth + 1;
        const headerRows = buildHeaderRows(currentVisibleColumns, originalColumnConfig, numRows, {
            createNewData,
            editMode,
            getFilterElement,
            getMatchModeOptions
        });
        if (showSelection) {
            headerRows[0].unshift(<Column key="selection-group" rowSpan={numRows} style={{ width: '3em' }} />);
        }
        return (
            <ColumnGroup>
                {headerRows.map((row, i) => (
                    <Row key={`hr-${i}-${row}`}>{row}</Row>
                ))}
            </ColumnGroup>
        );
    }, [columns, useHeaderGrouping, visibleColumns, createNewData, editMode, showSelection, getFilterElement, getMatchModeOptions]);

    const paginationTemplate = useMemo(() => {
        const commonProps = {
            FirstPageLink: (options) => <PaginationLink options={options} label="First" isDisabled={isDisabled} />,
            PrevPageLink: (options) => <PaginationLink options={options} label="Previous" isDisabled={isDisabled} />,
            NextPageLink: (options) => <PaginationLink options={options} label="Next" isDisabled={isDisabled} />,
            LastPageLink: (options) => <PaginationLink options={options} label="Last" isDisabled={isDisabled} />,
            PageLinks: (options) => (
                <button type="button" className={classNames(options.className, { 'p-disabled': isDisabled })} onClick={options.onClick} disabled={options.disabled || isDisabled}>
                    {(options.page ?? 0) + 1}
                </button>
            ),
            JumpToPageInput: (options) => {
                const currentFirst = useLazy ? (lazyState?.first ?? 0) : (options.first ?? clientFirst ?? 0);
                const currentRows = useLazy ? (lazyState?.rows ?? 10) : (options.rows ?? clientRows ?? 10);
                const currentTotal = useLazy ? (totalRecords ?? 0) : (options.totalRecords ?? value?.length ?? 0);

                return (
                    <GoToPageInput
                        first={currentFirst}
                        rows={currentRows}
                        totalRecords={currentTotal}
                        onPageChange={useLazy ? onPage : onClientPage}
                        disabled={options.disabled || isDisabled}
                    />
                );
            }
        };

        const dropdownOptions = perPageAllowed.map((v) => ({ label: v, value: v }));

        if (useLazy) {
            return {
                ...commonProps,
                layout: 'RowsPerPageDropdown FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink JumpToPageInput',
                RowsPerPageDropdown: (options) => {
                    const startIndex = totalRecords > 0 ? (lazyState?.first ?? 0) + 1 : 0;
                    const endIndex = Math.min((lazyState?.first ?? 0) + (lazyState?.rows ?? 0), totalRecords);
                    return (
                        <div className="flex align-items-center gap-2">
                            <Dropdown value={options.value} options={dropdownOptions} onChange={options.onChange} disabled={isDisabled} />
                            <span>{`${startIndex}-${endIndex} of ${totalRecords.toLocaleString()}`} Rows</span>
                        </div>
                    );
                }
            };
        }

        // Mode Non-Lazy
        return {
            ...commonProps,
            layout: 'RowsPerPageDropdown FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink JumpToPageInput',
            RowsPerPageDropdown: (options) => {
                const currentFirst = options.first ?? clientFirst ?? 0;
                const currentRows = options.rows ?? clientRows ?? 10;
                const currentTotal = options.totalRecords ?? value?.length ?? 0;

                const startIndex = currentTotal > 0 ? currentFirst + 1 : 0;
                const endIndex = Math.min(currentFirst + currentRows, currentTotal);

                return (
                    <div className="flex align-items-center gap-2">
                        <Dropdown
                            value={options.value}
                            options={dropdownOptions}
                            onChange={options.onChange}
                            disabled={isDisabled}
                        />
                        <span className="text-color-secondary user-select-none">
                            {`${startIndex}-${endIndex} of ${currentTotal.toLocaleString()}`} Rows
                        </span>
                    </div>
                );
            }
        };
    }, [useLazy, lazyState, totalRecords, value, perPageAllowed, isDisabled, clientFirst, clientRows]);

    // --- Return values to be used by the component ---
    return {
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
    };
};