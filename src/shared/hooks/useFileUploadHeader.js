// src/hooks/useFileUploadHeader.js

import { useRef, useState, useCallback } from 'react';
import * as ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { exportService } from '../services/exportService'; // Pastikan path ini benar

export const useFileUploadHeader = ({ onUpload, downloadTemplateData, exportData, processBe = false, selectedItemsCount = 0 }) => {
    const fileInputRef = useRef(null);
    const [selectedFileName, setSelectedFileName] = useState('No file selected');
    const [invalidFileUpload, setInvalidFileUpload] = useState(true);
    const [loading, setLoading] = useState(false);

    const onBrowse = () => fileInputRef.current?.click();

    const onResetFile = useCallback(() => {
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
            setSelectedFileName('No file selected');
            setInvalidFileUpload(true);
        }
    }, []);

    const handleSingleSheetUpload = useCallback(async (buffer) => {
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(buffer);
        const worksheet = workbook.worksheets[0];
        onUpload(worksheet.getSheetValues());
    }, [onUpload]);

    const handleMultiSheetUpload = useCallback(async (buffer) => {
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(buffer);
        const sheetData = {};

        workbook.eachSheet((worksheet) => {
            const rows = [];
            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber > 1) {
                    rows.push(row.values.slice(1));
                }
            });
            sheetData[worksheet.name] = rows;
        });

        onUpload(sheetData);
    }, [onUpload]);

    const handleBase64Upload = useCallback(async (file, reader) => {
        reader.readAsDataURL(file);
        reader.onload = async () => {
            try {
                const base64String = reader.result.split(',')[1];
                await onUpload({
                    fileName: file.name,
                    fileType: file.type,
                    base64Data: base64String,
                    fileExtension: file.name.split('.').pop()
                });
                setInvalidFileUpload(true);
                setLoading(false);
            } catch (error) {
                console.error('Upload error:', error);
                setLoading(false);
            }
        };
    }, [onUpload]);

    const handleArrayBufferUpload = useCallback(async (file, reader) => {
        reader.readAsArrayBuffer(file);
        reader.onload = async (e) => {
            const buffer = e.target.result;
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.load(buffer);

            if (workbook.worksheets.length === 1) {
                await handleSingleSheetUpload(buffer);
            } else {
                await handleMultiSheetUpload(buffer);
            }
            setInvalidFileUpload(true);
            setLoading(false);
        };
    }, [handleSingleSheetUpload, handleMultiSheetUpload]);

    const handleFileUpload = useCallback(async () => {
        const file = fileInputRef.current.files[0];
        if (!file) {
            setInvalidFileUpload(true);
            return;
        }

        setLoading(true);
        const reader = new FileReader();

        processBe ? await handleBase64Upload(file, reader) : await handleArrayBufferUpload(file, reader);

        reader.onerror = () => {
            setLoading(false);
            onResetFile();
        };
    }, [processBe, handleBase64Upload, handleArrayBufferUpload, onResetFile]);

    const handleFileChange = (e) => {
        if (e.target.files.length === 0) {
            setInvalidFileUpload(true);
            setSelectedFileName('No file selected.');
        } else {
            setInvalidFileUpload(false);
            setSelectedFileName(e.target.files[0].name);
        }
    };

    const generateTemplateWorkbook = async (workbook) => {
        const worksheet = workbook.addWorksheet('Sheet1');

        if (downloadTemplateData.header) {
            worksheet.columns = downloadTemplateData.header;
        }

        if (downloadTemplateData.rows) {
            worksheet.addRows(downloadTemplateData.rows);
        }

        const totalRowsToValidate = 100;
        const LOVData = downloadTemplateData?.LOVData || [];

        LOVData.forEach((lov) => {
            const newSheet = workbook.addWorksheet(lov.sheetName);
            newSheet.columns = [
                { header: 'No', key: 'No' },
                { header: 'Value', key: 'Value' }
            ];
            newSheet.addRows(lov.values());
        });

        LOVData.forEach((lov) => {
            if (typeof lov.setupDataValidation === 'function') {
                try {
                    lov.setupDataValidation(worksheet, totalRowsToValidate, workbook);
                } catch (error) {
                    console.error(`Error applying data validation for ${lov.sheetName}:`, error);
                }
            }
        });
    };

    const onDownloadTemplate = async () => {
        const workbook = new ExcelJS.Workbook();

        if (downloadTemplateData?.sheets?.length) {
            downloadTemplateData.sheets.forEach((sheetInfo) => {
                const worksheet = workbook.addWorksheet(sheetInfo.sheetName);
                if (sheetInfo.headers) worksheet.addRows(sheetInfo.headers);
                if (sheetInfo.data?.length) worksheet.addRows(sheetInfo.data);
            });

            if (downloadTemplateData?.LOVData?.length > 0) {
                downloadTemplateData.LOVData.forEach((lov) => {
                    const newSheet = workbook.addWorksheet(lov.sheetName);
                    newSheet.columns = [
                        { header: 'No', key: 'No' },
                        { header: 'Value', key: 'Value' },
                        { header: 'Name', key: 'Name' }
                    ];
                    newSheet.addRows(lov.values());
                });
            }
        } else {
            await generateTemplateWorkbook(workbook);
        }

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        saveAs(blob, `${downloadTemplateData.filename || 'templateOutput'}.xlsx`);
    };

    const onExportExcel = useCallback(async (selectedOnly = false) => {
        try {
            const data = await exportData(selectedOnly);
            if (data) await exportService.exportToExcel(data);
        } catch (error) {
            console.error('Error exporting to Excel:', error);
        }
    }, [exportData]);

    const onExportPDF = useCallback(async (selectedOnly = false) => {
        try {
            const data = await exportData(selectedOnly);
            console.warn("DATA: ", data, 'L')
            if (data) await exportService.exportToPDF(data, 'L');
        } catch (error) {
            console.error('Error exporting to PDF:', error);
        }
    }, [exportData]);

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

    return {
        fileInputRef,
        selectedFileName,
        invalidFileUpload,
        loading,
        onBrowse,
        onResetFile,
        handleFileUpload,
        handleFileChange,
        onDownloadTemplate,
        onExportExcel,
        exportItems,
    };
};