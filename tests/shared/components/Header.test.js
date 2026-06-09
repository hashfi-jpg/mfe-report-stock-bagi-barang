import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Header from '../../../src/shared/components/Header';
import { exportService } from '../../../src/shared/services/exportService';

// Mocking service & komponen anak
jest.mock('../../../src/shared/services/exportService');

// Mock komponen-komponen PrimeReact
jest.mock('primereact/button', () => ({
    // eslint-disable-next-line react/prop-types
    Button: ({ label, icon, ...props }) => <button {...props}>{label || icon}</button>,
}));
jest.mock('primereact/inputtext', () => ({
    // eslint-disable-next-line react/prop-types
    InputText: (props) => <input type="text" {...props} />,
}));
jest.mock('primereact/dropdown', () => ({
    // eslint-disable-next-line react/prop-types
    Dropdown: ({ options, value, onChange, placeholder }) => (
        <select value={value} onChange={(e) => onChange({ value: e.target.value })} data-testid="filter-dropdown">
            <option value="">{placeholder}</option>
            {/* FIX: Pastikan options adalah array sebelum di-map */}
            {Array.isArray(options) && options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                    {opt.label}
                </option>
            ))}
        </select>
    ),
}));
jest.mock('primereact/splitbutton', () => ({
    // eslint-disable-next-line react/prop-types
    SplitButton: ({ label, model, onClick }) => (
        <div>
            <button onClick={onClick}>{label}</button>
            <div data-testid="export-menu">
                {model.map((item) => (
                    <button key={item.label} onClick={item.command} disabled={item.disabled}>
                        {item.label}
                    </button>
                ))}
            </div>
        </div>
    ),
}));

describe('Header Component', () => {
    // Siapkan mock functions untuk props
    const onNewMock = jest.fn();
    const onSearchMock = jest.fn();
    const onFilterChangeMock = jest.fn();
    const exportDataMock = jest.fn().mockResolvedValue({ filename: 'test', sheets: [] });

    const filterOptions = [
        { label: 'Aktif', value: 'aktif' },
        { label: 'Tidak Aktif', value: 'tidak_aktif' },
    ];

    // Properti default untuk menghindari repetisi
    const defaultProps = {
        title: "Test",
        onNew: onNewMock,
        onSearch: onSearchMock,
        filterOptions: filterOptions,
        selectedFilter: "aktif",
        onFilterChange: onFilterChangeMock,
        exportData: exportDataMock,
    };

    beforeEach(() => {
        // Bersihkan semua mock sebelum setiap tes
        jest.clearAllMocks();
    });

    it('merender judul dengan benar', () => {
        render(<Header title="Judul Halaman" showFilter={false} showSearch={false} showNewButton={false} />);
        expect(screen.getByRole('heading', { name: /Judul Halaman/i })).toBeInTheDocument();
    });

    it('tidak menampilkan tombol jika prop show* adalah false', () => {
        render(<Header title="Test" showNewButton={false} showFilter={false} showSearch={false} showExportButton={false} />);
        expect(screen.queryByRole('button', { name: 'New' })).not.toBeInTheDocument();
        expect(screen.queryByTestId('filter-dropdown')).not.toBeInTheDocument();
        expect(screen.queryByPlaceholderText('Search...')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Export' })).not.toBeInTheDocument();
    });

    it('memanggil callback yang benar saat berinteraksi dengan tombol', () => {
        render(<Header {...defaultProps} />);

        // Klik New
        fireEvent.click(screen.getByRole('button', { name: 'New' }));
        expect(onNewMock).toHaveBeenCalledTimes(1);

        // Ketik di Search
        const searchInput = screen.getByPlaceholderText('Search...');
        fireEvent.change(searchInput, { target: { value: 'testing' } });
        expect(onSearchMock).toHaveBeenCalledWith('testing');

        // Ubah Filter
        const filterDropdown = screen.getByTestId('filter-dropdown');
        fireEvent.change(filterDropdown, { target: { value: 'tidak_aktif' } });
        expect(onFilterChangeMock).toHaveBeenCalledWith('tidak_aktif');
    });

    // --- Pengujian Fungsionalitas Export ---
    it('memanggil onExportExcel saat tombol utama "Export" diklik', async () => {
        render(<Header {...defaultProps} showExportButton={true} />);
        fireEvent.click(screen.getByRole('button', { name: 'Export' }));

        await waitFor(() => {
            expect(exportDataMock).toHaveBeenCalledWith(false);
            expect(exportService.exportToExcel).toHaveBeenCalled();
        });
    });

    it('menonaktifkan "Export Selected" jika selectedItemsCount adalah 0', () => {
        render(<Header {...defaultProps} showExportButton={true} selectedItemsCount={0} />);
        const exportSelectedButton = screen.getByRole('button', { name: 'Export Selected Rows to Excel' });
        expect(exportSelectedButton).toBeDisabled();
    });

    it('mengaktifkan "Export Selected" jika selectedItemsCount lebih dari 0', () => {
        render(<Header {...defaultProps} showExportButton={true} selectedItemsCount={1} />);
        const exportSelectedButton = screen.getByRole('button', { name: 'Export Selected Rows to Excel' });
        expect(exportSelectedButton).not.toBeDisabled();
    });

    it('memanggil onExportExcel(true) saat opsi "Export Selected" diklik', async () => {
        render(<Header {...defaultProps} showExportButton={true} selectedItemsCount={1} />);
        const exportSelectedButton = screen.getByRole('button', { name: 'Export Selected Rows to Excel' });
        fireEvent.click(exportSelectedButton);

        await waitFor(() => {
            expect(exportDataMock).toHaveBeenCalledWith(true);
            expect(exportService.exportToExcel).toHaveBeenCalled();
        });
    });

    it('memanggil onExportPDF saat opsi "Export to PDF" diklik', async () => {
        render(<Header {...defaultProps} showExportButton={true} selectedItemsCount={1} />);
        const exportPdfButton = screen.getByRole('button', { name: 'Export to PDF' });
        fireEvent.click(exportPdfButton);

        await waitFor(() => {
            expect(exportDataMock).toHaveBeenCalledWith(true);
            expect(exportService.exportToPDF).toHaveBeenCalled();
        });
    });

    it('menangani error dengan baik saat export gagal', async () => {
        const error = new Error('Gagal mengekspor data');
        const exportDataGagalMock = jest.fn().mockRejectedValue(error);
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        render(<Header {...defaultProps} showExportButton={true} exportData={exportDataGagalMock} />);
        fireEvent.click(screen.getByRole('button', { name: 'Export' }));

        await waitFor(() => {
            expect(consoleErrorSpy).toHaveBeenCalledWith('Error exporting to Excel:', error);
        });

        consoleErrorSpy.mockRestore();
    });
});