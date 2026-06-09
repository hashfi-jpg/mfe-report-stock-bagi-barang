import React from 'react';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { SplitButton } from 'primereact/splitbutton';
import {exportService} from '../services/exportService';
import '../styles/Header.css';
import PropTypes from 'prop-types';

const Header = ({ title, onNew, onSearch, filterOptions, selectedFilter, onFilterChange, showNewButton = true, showFilter = true, showSearch = true, ExportButtonComponent, showExportButton = false, exportData, selectedItemsCount = 0 }) => {
    const onExportExcel = async (selectedOnly = false) => {
        try {
            const data = await exportData(selectedOnly);
            if (data) {
                await exportService.exportToExcel(data);
            }
        } catch (error) {
            console.error('Error exporting to Excel:', error);
        }
    };

    const onExportPDF = async (selectedOnly = false) => {
        try {
            const data = await exportData(selectedOnly);
            if (data) {
                await exportService.exportToPDF(data, 'L');
            }
        } catch (error) {
            console.error('Error exporting to PDF:', error);
        }
    };

    const exportItems = [
        {
            label: 'Export All Data to Excel',
            icon: 'pi pi-file-excel',
            command: () => onExportExcel(false)
        },
        {
            label: 'Export Selected Rows to Excel',
            icon: 'pi pi-file-excel',
            command: () => onExportExcel(true),
            disabled: selectedItemsCount === 0
        },
        {
            label: 'Export to PDF',
            icon: 'pi pi-file-pdf',
            command: () => onExportPDF(selectedItemsCount !== 0)
        }
    ];

    return (
        <div className="card" style={{ background: 'var(--surface-card)', padding: '0.8rem', borderRadius: '10px', marginBottom: '1rem' }}>
            <div className="flex justify-content-between align-items-center">
                <div className="flex align-items-center">
                    <h1 className="text-xl font-bold m-0" style={{ color: 'var(--primary-color)' }}>
                        {title}
                    </h1>
                </div>
                <div className="flex gap-2">
                    {showNewButton && <Button label="New" icon="pi pi-plus" severity="info" onClick={onNew} />}
                    {showFilter && <Dropdown value={selectedFilter} options={filterOptions} onChange={(e) => onFilterChange(e.value)} placeholder="Filter" style={{ color: 'var(--primary-color)', borderColor: 'var(--primary-color)' }} />}

                    {showSearch && (
                        <div className="p-inputgroup" style={{ maxWidth: '300px' }}>
                            <InputText placeholder="Search..." onChange={(e) => onSearch(e.target.value)} />
                            <Button
                                icon="pi pi-search"
                                style={{
                                    background: 'linear-gradient(to bottom left, var(--primary-color), var(--primary-color))',
                                    border: 'none'
                                }}
                            />
                        </div>
                    )}
                    {showExportButton && (
                        <SplitButton
                            label="Export"
                            icon="pi pi-download"
                            dropdownIcon="pi pi-angle-down"
                            model={exportItems}
                            className="p-button-outlined"
                            onClick={() => onExportExcel()} // Default action ketika tombol utama diklik
                        />
                    )}
                    { ExportButtonComponent }
                </div>
            </div>
        </div>
    );
};


Header.propTypes = {
    title: PropTypes.string,
    onNew: PropTypes.func,
    onSearch: PropTypes.func,
    filterOptions: PropTypes.array,
    selectedFilter: PropTypes.string,
    onFilterChange: PropTypes.func,
    showNewButton: PropTypes.bool,
    showFilter: PropTypes.bool,
    showSearch: PropTypes.bool,
    ExportButtonComponent: PropTypes.element,
    showExportButton: PropTypes.bool,
    exportData: PropTypes.func,
    selectedItemsCount: PropTypes.number
};

export default Header;
