import { exportService } from '../../../src/shared/services/exportService';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Mocking the dependencies
jest.mock('exceljs');
jest.mock('file-saver');
jest.mock('jspdf');
jest.mock('jspdf-autotable');

const mockData = {
    "filename": "Master-Color-Export",
    "header": [
        { "header": "KODE", "key": "vcode", "width": 20 },
        { "header": "DESKRIPSI", "key": "vdescription", "width": 30 }
    ],
    "rows": [
        { "id": "55803ba1-db51-443b-b374-67038f02684c", "vcode": "Brown", "vdescription": "Brown" },
        { "id": "69fcfeaf-de60-49fd-baa8-76d0d69ce712", "vcode": "Coklat", "vdescription": null },
        { "id": "a1b2c3d4-e5f6-7890-1234-567890abcdef", "vcode": "Red", "vdescription": undefined }
    ]
};

describe('exportService', () => {

    beforeEach(() => {
        ExcelJS.Workbook.mockClear();
        saveAs.mockClear();
        jsPDF.mockClear();
        autoTable.mockClear();
        console.error = jest.fn();
    });

    describe('exportToPDF', () => {
        let mockPdf;

        // ✨ FIX: Memastikan SEMUA mock pageSize memiliki fungsi getWidth dan getHeight untuk menghindari TypeError
        const mockPageSizeWithHeightProp = { width: 210, height: 297, getWidth: () => 210, getHeight: () => 297 };
        const mockPageSizeWithGetHeightFunc = { width: 210, getWidth: () => 210, getHeight: () => 297 }; // Tidak punya property .height

        const setupPdfMock = (pageSizeMock) => {
            mockPdf = {
                setFont: jest.fn(),
                setFontSize: jest.fn(),
                text: jest.fn(),
                save: jest.fn(),
                internal: {
                    pageSize: pageSizeMock,
                    getNumberOfPages: () => 2,
                    getFontSize: () => 8,
                    scaleFactor: 1.5,
                },
                setPage: jest.fn(),
                setFillColor: jest.fn(),
                rect: jest.fn(),
                setTextColor: jest.fn(),
                getStringUnitWidth: jest.fn().mockReturnValue(20),
            };
            jsPDF.mockImplementation(() => mockPdf);

            autoTable.mockImplementation((doc, options) => {
                if (options.didDrawPage) {
                    options.didDrawPage({ doc });
                }
            });
        };

        it('should draw page footers using pageSize.height property', async () => {
            setupPdfMock(mockPageSizeWithHeightProp);
            await exportService.exportToPDF(mockData);

            expect(jsPDF).toHaveBeenCalledWith('p', 'mm', 'a4');
            expect(mockPdf.text).toHaveBeenCalledWith('Master Color Export', 15, 15);
            expect(mockPdf.save).toHaveBeenCalledWith('Master-Color-Export.pdf');
            expect(mockPdf.setPage).toHaveBeenCalledTimes(2);
        });

        it('should draw page footers using pageSize.getHeight function', async () => {
            setupPdfMock(mockPageSizeWithGetHeightFunc);
            await exportService.exportToPDF(mockData);
            expect(mockPdf.setPage).toHaveBeenCalledTimes(2);
        });

        it('should correctly format a camelCase filename with spaces', async () => {
            setupPdfMock(mockPageSizeWithHeightProp);
            const camelCaseData = { ...mockData, filename: 'camelCase Filename' };
            await exportService.exportToPDF(camelCaseData);
            // ✨ FIX: Ekspektasi sekarang harus sesuai dengan output dari fungsi wordify yang sudah diperbaiki
            expect(mockPdf.text).toHaveBeenCalledWith('camel Case Filename', 15, 15);
        });

        it('should handle a null filename by using an empty string', async () => {
            setupPdfMock(mockPageSizeWithHeightProp);
            const nullData = { ...mockData, filename: null };
            await exportService.exportToPDF(nullData);
            expect(mockPdf.text).toHaveBeenCalledWith('', 15, 15);
        });

        it('should handle an empty data object gracefully', async () => {
            setupPdfMock(mockPageSizeWithHeightProp);
            const emptyData = { filename: 'Empty', header: [], rows: [] };
            await exportService.exportToPDF(emptyData);
            expect(mockPdf.save).toHaveBeenCalledWith('Empty.pdf');
        });

        it('should log an error and re-throw when PDF generation fails', async () => {
            setupPdfMock(mockPageSizeWithHeightProp);
            const error = new Error('PDF generation failed');
            jsPDF.mockImplementation(() => { throw error; });
            await expect(exportService.exportToPDF(mockData)).rejects.toThrow('PDF generation failed');
            expect(console.error).toHaveBeenCalledWith('Error exporting PDF:', error);
        });
    });

    describe('exportToExcel', () => {
        let mockWorksheet;
        let mockWorkbook;

        beforeEach(() => {
            mockWorksheet = {
                addRow: jest.fn(),
                getRow: jest.fn().mockReturnThis(),
                _columns: [],
                set columns(cols) {
                    this._columns = cols.map(c => ({
                        ...c,
                        eachCell: jest.fn((options, callback) => {
                            callback({ value: 'pendek' });
                            callback({ value: 'ini adalah teks yang sangat panjang untuk menguji max length' });
                            callback({ value: null });
                        }),
                    }));
                },
                get columns() { return this._columns; },
                eachRow: jest.fn((callback) => {
                    const mockCell = { value: 'mock value', border: {}, fill: {} };
                    const mockRow = { eachCell: (cellCallback) => cellCallback(mockCell) };
                    callback(mockRow, 1);
                    callback(mockRow, 2);
                }),
                font: {},
            };
            mockWorkbook = {
                addWorksheet: jest.fn().mockReturnValue(mockWorksheet),
                xlsx: { writeBuffer: jest.fn().mockResolvedValue(new ArrayBuffer(8)) },
            };
            ExcelJS.Workbook.mockImplementation(() => mockWorkbook);
        });

        it('should export data to an Excel file successfully and auto-fit columns', async () => {
            await exportService.exportToExcel(mockData);

            expect(ExcelJS.Workbook).toHaveBeenCalled();
            expect(mockWorkbook.addWorksheet).toHaveBeenCalledWith('Sheet1');
            expect(mockWorksheet.addRow).toHaveBeenCalledTimes(mockData.rows.length);
            expect(mockWorksheet.columns[0].eachCell).toHaveBeenCalled();
            expect(mockWorksheet.columns[0].width).toBe(30);
            expect(mockWorkbook.xlsx.writeBuffer).toHaveBeenCalled();
            expect(saveAs).toHaveBeenCalled();
            expect(saveAs.mock.calls[0][1]).toBe('Master-Color-Export.xlsx');
        });

        it('should log an error and re-throw when Excel generation fails', async () => {
            const error = new Error('Excel generation failed');
            mockWorkbook.xlsx.writeBuffer.mockRejectedValue(error);
            await expect(exportService.exportToExcel(mockData)).rejects.toThrow('Excel generation failed');
            expect(console.error).toHaveBeenCalledWith('Error exporting Excel:', error);
        });
    });
});