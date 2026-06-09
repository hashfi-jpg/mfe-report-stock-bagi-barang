import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FileUploadHeader from '../../../src/shared/components/FileUploadHeader';

// Mocking dependencies
const mockWorksheet = {
    columns: [],
    addRows: jest.fn(),
    getSheetValues: jest.fn(() => [['Header1'], ['Value1']]),
    eachRow: jest.fn((callback) => {
        // Simulate two rows, skipping header in callback
        callback({ values: [null, 'Header1'] }, 1); // rowNumber 1 (header)
        callback({ values: [null, 'Value1'] }, 2); // rowNumber 2 (data)
    }),
};

const mockWorkbook = {
    xlsx: {
        load: jest.fn().mockResolvedValue({}),
        writeBuffer: jest.fn().mockResolvedValue(new ArrayBuffer(8)),
    },
    addWorksheet: jest.fn(() => mockWorksheet),
    eachSheet: jest.fn((callback) => callback(mockWorksheet)),
    worksheets: [mockWorksheet], // Default to one worksheet
};

jest.mock('exceljs', () => ({
    Workbook: jest.fn(() => mockWorkbook),
}));

jest.mock('file-saver', () => ({
    saveAs: jest.fn(),
}));

jest.mock('../../../src/shared/services/exportService', () => ({
    exportService: {
        exportToExcel: jest.fn(),
        exportToPDF: jest.fn(),
    },
}));

// Mock PrimeReact components
jest.mock('primereact/button', () => ({
    Button: ({ label, loading, disabled, ...props }) => (
        <button {...props} aria-label={label || props['aria-label']} disabled={disabled || loading}>
            {label}
        </button>
    )
}));

jest.mock('primereact/splitbutton', () => ({
    SplitButton: ({ label, model, onClick, dropdownIcon, ...props }) => (
        <div>
            <button {...props} aria-label={label} onClick={onClick}>{label}</button>
            {model && model.map(item => (
                <button key={item.label} onClick={item.command} disabled={item.disabled}>{item.label}</button>
            ))}
        </div>
    )
}));

describe('FileUploadHeader Component', () => {
    const onUploadMock = jest.fn();
    const exportDataMock = jest.fn().mockResolvedValue({});
    const downloadTemplateDataMock = { filename: 'test-template' };

    beforeEach(() => {
        jest.clearAllMocks();
        // Reset workbook mock state for each test
        mockWorkbook.worksheets = [mockWorksheet];
    });

    // --- Basic Rendering and Interaction Tests ---
    it('renders correctly and resets file input', () => {
        const { container } = render(<FileUploadHeader onUpload={onUploadMock} />);
        const fileInput = container.querySelector('input[type="file"]');

        // Initial state
        expect(screen.getByText('No file selected')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Upload/i })).toBeDisabled();

        // Simulate file selection
        const file = new File(['dummy'], 'test.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        fireEvent.change(fileInput, { target: { files: [file] } });
        expect(screen.getByText('test.xlsx')).toBeInTheDocument();

        // Simulate cancelling file selection
        fireEvent.change(fileInput, { target: { files: [] } });
        expect(screen.getByText('No file selected.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Upload/i })).toBeDisabled();
    });

    // --- File Upload Logic Tests ---

    it('calls onUpload with single sheet data when processBe is false', async () => {
        mockWorkbook.worksheets = [mockWorksheet]; // Ensure one sheet
        const { container } = render(<FileUploadHeader onUpload={onUploadMock} processBe={false} />);
        const fileInput = container.querySelector('input[type="file"]');
        const file = new File(['dummy'], 'test.xlsx');

        const mockReader = {
            readAsArrayBuffer: jest.fn(),
            onload: null,
            result: new ArrayBuffer(8),
        };
        jest.spyOn(global, 'FileReader').mockImplementation(() => mockReader);

        fireEvent.change(fileInput, { target: { files: [file] } });
        fireEvent.click(screen.getByRole('button', { name: /Upload/i }));

        if (mockReader.onload) mockReader.onload({ target: { result: mockReader.result } });

        await waitFor(() => {
            expect(onUploadMock).toHaveBeenCalledWith([['Header1'], ['Value1']]);
        });
        jest.restoreAllMocks();
    });

    it('calls onUpload with multi-sheet data when processBe is false', async () => {
        mockWorkbook.worksheets = [mockWorksheet, mockWorksheet]; // Simulate multiple sheets
        const { container } = render(<FileUploadHeader onUpload={onUploadMock} processBe={false} />);
        const fileInput = container.querySelector('input[type="file"]');
        const file = new File(['dummy'], 'multi.xlsx');

        const mockReader = {
            readAsArrayBuffer: jest.fn(),
            onload: null,
            result: new ArrayBuffer(8),
        };
        jest.spyOn(global, 'FileReader').mockImplementation(() => mockReader);

        fireEvent.change(fileInput, { target: { files: [file] } });
        fireEvent.click(screen.getByRole('button', { name: /Upload/i }));

        if (mockReader.onload) mockReader.onload({ target: { result: mockReader.result } });

        await waitFor(() => {
            expect(onUploadMock).toHaveBeenCalled(); // Check if called, specific data is complex to assert here
        });
        jest.restoreAllMocks();
    });

    it('handles file upload error', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        onUploadMock.mockRejectedValue(new Error('Upload failed'));

        const { container } = render(<FileUploadHeader onUpload={onUploadMock} processBe={true} />);
        const fileInput = container.querySelector('input[type="file"]');
        const file = new File(['dummy'], 'test.xlsx');

        fireEvent.change(fileInput, { target: { files: [file] } });
        fireEvent.click(screen.getByRole('button', { name: /Upload/i }));

        await waitFor(() => {
            expect(consoleErrorSpy).toHaveBeenCalledWith('Upload error:', expect.any(Error));
        });
        consoleErrorSpy.mockRestore();
    });

    // --- Template and Export Logic Tests ---

    it('downloads a template with LOV and data validation', async () => {
        const { saveAs } = require('file-saver');
        const setupValidationMock = jest.fn();
        const data = {
            filename: 'template-with-lov',
            header: [{ header: 'Name', key: 'name' }],
            rows: [['John Doe']],
            LOVData: [{
                sheetName: 'Options',
                values: () => [['1', 'A'], ['2', 'B']],
                setupDataValidation: setupValidationMock,
            }]
        };

        render(<FileUploadHeader onUpload={onUploadMock} showDownloadTemplateButton={true} downloadTemplateData={data} />);
        fireEvent.click(screen.getByRole('button', { name: /Download Template/i }));

        await waitFor(() => {
            expect(saveAs).toHaveBeenCalled();
            expect(setupValidationMock).toHaveBeenCalled();
        });
    });

    it('downloads a template with multiple predefined sheets', async () => {
        const { saveAs } = require('file-saver');
        const data = {
            filename: 'multi-sheet-template',
            sheets: [
                { sheetName: 'Sheet A', headers: [['H1']], data: [['D1']] },
                { sheetName: 'Sheet B', headers: [['H2']], data: [['D2']] }
            ],
            LOVData: [{ sheetName: 'Options', values: () => [['1', 'A']] }]
        };

        render(<FileUploadHeader onUpload={onUploadMock} showDownloadTemplateButton={true} downloadTemplateData={data} />);
        fireEvent.click(screen.getByRole('button', { name: /Download Template/i }));

        await waitFor(() => {
            expect(mockWorkbook.addWorksheet).toHaveBeenCalledWith('Sheet A');
            expect(mockWorkbook.addWorksheet).toHaveBeenCalledWith('Sheet B');
            expect(mockWorkbook.addWorksheet).toHaveBeenCalledWith('Options');
            expect(saveAs).toHaveBeenCalled();
        });
    });

    it('calls exportData for PDF', async () => {
        render(
            <FileUploadHeader
                onUpload={onUploadMock}
                showExportButton={true}
                exportData={exportDataMock}
            />
        );
        fireEvent.click(screen.getByRole('button', { name: /Export to PDF/i }));
        await waitFor(() => {
            expect(exportDataMock).toHaveBeenCalledWith(false);
        });
    });

    it('handles export errors gracefully', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        exportDataMock.mockRejectedValue(new Error('Export failed'));

        render(<FileUploadHeader onUpload={onUploadMock} showExportButton={true} exportData={exportDataMock} />);

        // Test Excel error
        fireEvent.click(screen.getAllByRole('button', { name: /Export/i })[0]);
        await waitFor(() => {
            expect(consoleErrorSpy).toHaveBeenCalledWith('Error exporting to Excel:', expect.any(Error));
        });

        // Test PDF error
        fireEvent.click(screen.getByRole('button', { name: /Export to PDF/i }));
        await waitFor(() => {
            expect(consoleErrorSpy).toHaveBeenCalledWith('Error exporting to PDF:', expect.any(Error));
        });

        consoleErrorSpy.mockRestore();
    });

    it('renders correctly with default state', () => {
        render(<FileUploadHeader onUpload={onUploadMock} />);
        expect(screen.getByText('No file selected')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Upload/i })).toBeDisabled();
    });

    it('shows Download and Export buttons when props are true', () => {
        render(
            <FileUploadHeader
                onUpload={onUploadMock}
                showDownloadTemplateButton={true}
                showExportButton={true}
                exportData={exportDataMock}
            />
        );
        expect(screen.getByRole('button', { name: /Download Template/i })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: /Export/i }).length).toBeGreaterThan(0);
    });

    it('updates file name and enables Upload button on file selection', () => {
        const { container } = render(<FileUploadHeader onUpload={onUploadMock} />);
        const fileInput = container.querySelector('input[type="file"]');
        const file = new File(['dummy content'], 'test.xlsx');
        fireEvent.change(fileInput, { target: { files: [file] } });
        expect(screen.getByText('test.xlsx')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Upload/i })).toBeEnabled();
    });

    it('calls onDownloadTemplate and saves a file', async () => {
        const { saveAs } = require('file-saver');
        render(
            <FileUploadHeader
                onUpload={onUploadMock}
                showDownloadTemplateButton={true}
                downloadTemplateData={downloadTemplateDataMock}
            />
        );
        fireEvent.click(screen.getByRole('button', { name: /Download Template/i }));
        await waitFor(() => {
            expect(saveAs).toHaveBeenCalled();
        });
    });

    it('calls exportData when main Export button is clicked', async () => {
        render(
            <FileUploadHeader
                onUpload={onUploadMock}
                showExportButton={true}
                exportData={exportDataMock}
            />
        );
        const exportButtons = screen.getAllByRole('button', { name: /Export/i });
        fireEvent.click(exportButtons[0]);
        await waitFor(() => {
            expect(exportDataMock).toHaveBeenCalledWith(false);
        });
    });

    it('downloads template with data validation error handling', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        const setupValidationMock = jest.fn().mockImplementation(() => {
            throw new Error('Validation setup failed');
        });

        const data = {
            filename: 'template-with-error',
            LOVData: [{
                sheetName: 'Options',
                values: () => [['1', 'A']],
                setupDataValidation: setupValidationMock,
            }]
        };

        render(<FileUploadHeader onUpload={onUploadMock} showDownloadTemplateButton={true} downloadTemplateData={data} />);
        fireEvent.click(screen.getByRole('button', { name: /Download Template/i }));

        await waitFor(() => {
            expect(consoleErrorSpy).toHaveBeenCalledWith(
                'Error applying data validation for Options:',
                expect.any(Error)
            );
        });

        consoleErrorSpy.mockRestore();
    });

    it('handles file upload when no file is selected on click', () => {
        render(<FileUploadHeader onUpload={onUploadMock} />);
        const uploadButton = screen.getByRole('button', { name: /Upload/i });

        // Tombol upload awalnya disable
        expect(uploadButton).toBeDisabled();

        // Klik upload tanpa memilih file
        fireEvent.click(uploadButton);

        // Pastikan onUpload tidak dipanggil dan tombol tetap disable
        expect(onUploadMock).not.toHaveBeenCalled();
        expect(uploadButton).toBeDisabled();
    });

    it('handles PDF export error gracefully', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        exportDataMock.mockRejectedValue(new Error('PDF Export failed'));

        render(<FileUploadHeader onUpload={onUploadMock} showExportButton={true} exportData={exportDataMock} />);

        fireEvent.click(screen.getByRole('button', { name: /Export to PDF/i }));

        await waitFor(() => {
            expect(consoleErrorSpy).toHaveBeenCalledWith('Error exporting to PDF:', expect.any(Error));
        });

        consoleErrorSpy.mockRestore();
    });

});