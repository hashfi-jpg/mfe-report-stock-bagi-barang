import { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { useRevoAppContext } from '@revoapp/revoapp';
import { addData, deleteData, getData, updateData } from '../redux/ReportStockBagiBarang.thunks';
import { setLazyState, resetLazyState } from '../redux/ReportStockBagiBarang.reducer';
import { multipleDeleteMessage } from '../../../shared/services/multipleDeleteMessage';
import AxiosInstance from '../../../api/axiosInstance';

const defaultValues = {
    tes: ''
};

export const useReportStockBagiBarang = () => {
    const dispatch = useDispatch();
    const { showRevoAppToast, showRevoConfirmDialog } = useRevoAppContext();
    const { items, loading, totalRecords, lazyState } = useSelector((state) => state.ReportStockBagiBarang);

    const [selectedItems, setSelectedItems] = useState([]);
    const [createNewData, setCreateNewData] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [editingRow, setEditingRow] = useState(null);

    const { control, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues });

    // const loadData = useCallback(() => { dispatch(getData('excel')); }, [dispatch, lazyState]);

    useEffect(() => { dispatch(resetLazyState()); }, [dispatch]);
    // useEffect(() => { loadData(); }, [lazyState, loadData]);

    const resetFormAndState = () => {
        reset(defaultValues);
        setCreateNewData(false); setEditMode(false); setEditingRow(null);
    };

    const onSaveSubmit = async (formData) => {
        const action = editMode ? updateData({ id: editingRow.id, data: { ...editingRow, ...formData } }) : addData(formData);
        try {
            await dispatch(action).unwrap();
            showRevoAppToast('success', 'Success', `Data has been successfully ${editMode ? 'updated' : 'created'}.`);
            resetFormAndState();
            loadData();
        } catch (error) {
            showRevoAppToast('error', 'Error', error || 'Failed to save data.');
        }
    };

    const handleDelete = async (ids) => {
        try {
            await dispatch(deleteData(ids)).unwrap();
            showRevoAppToast('success', 'Success', 'Selected data has been deleted.');
            setSelectedItems([]);
            loadData();
        } catch (error) {
            showRevoAppToast('error', 'Error', error || 'Failed to delete data.');
        }
    };

    const handleStartNew = (isNew) => {
        setCreateNewData(isNew); setEditMode(false); setEditingRow(null);
        reset(defaultValues);
        if (isNew && lazyState.first !== 0) {
            dispatch(setLazyState({ ...lazyState, first: 0, page: 1 }));
        }
    };

    const handleStartEditing = (rowData) => {
        setEditMode(true); setEditingRow(rowData); setCreateNewData(false);
        reset(rowData);
    };

    const handleCancelEditing = () => { resetFormAndState(); };

    const handleDeleteOneRow = (data) => {
        showRevoConfirmDialog(
            'Confirm Deletion',
            `Are you sure you want to delete "${data.tes}"?`,
            () => handleDelete([data.id])
        );
    };

    const handleDeleteBulkRows = () => {
        showRevoConfirmDialog(
            'Confirm Bulk Deletion',
            multipleDeleteMessage(selectedItems, 'tes', 'Inquiries Isi Nama'),
            () => handleDelete(selectedItems.map(item => item.id))
        );
    };

    const onPage = (e) => dispatch(setLazyState({ ...lazyState, first: e.first, rows: e.rows, page: e.page }));
    const onSort = (e) => dispatch(setLazyState({ ...lazyState, sortField: e.sortField, sortOrder: e.sortOrder === 1 ? 'asc' : 'desc' }));
    const onFilter = (e) => dispatch(setLazyState({ ...lazyState, first: 0, page: 1, filters: e.filters }));

    const handleExportReport = async ({ tanggalAwal, tanggalAkhir, formatType, isPreview }) => {
        let downloadUrl = null;
        
        try {
            // Format tanggal ke string sederhana (YYYY-MM-DD)
            const formatDate = (date) => {
                if (!date) return '';
                if (typeof date === 'string') return date;
                return new Date(date).toISOString().split('T')[0];
            };

            const payload = {
                tanggalAwal: formatDate(tanggalAwal),
                tanggalAkhir: formatDate(tanggalAkhir),
            };

            const baseURL = process.env.REACT_APP_API_URL || '';
            const endpoint = `msf_birt/Report/GetReport/ReportStockBagiBarang?format=${formatType}`;
            const fullUrl = `${baseURL}${endpoint}`;
            
            console.log('📡 Report request:', { 
                fullUrl, 
                payload, 
                format: formatType,
                timestamp: new Date().toISOString()
            });

            // Request dengan responseType: 'blob' tapi response bisa JSON
            const response = await AxiosInstance.post(
                endpoint,
                payload,
                { 
                    responseType: 'blob',
                    headers: { 'Content-Type': 'application/json' },
                    timeout: 30000
                }
            );

            const contentType = (response.headers['content-type'] || response.data?.type || '').toLowerCase();
            
            console.log('✅ Response received:', {
                status: response.status,
                statusText: response.statusText,
                contentType: contentType,
                size: response.data?.size,
            });

            // Validate response
            if (!response.data || response.data.size === 0) {
                throw new Error('Server returned empty response. Please check the date range and try again.');
            }

            // ⚠️ PENTING: Check jika response adalah JSON (server return semua format in base64)
            if (contentType.includes('application/json')) {
                try {
                    // Parse JSON response
                    const textData = await response.data.text();
                    console.log('📋 JSON Response received - parsing...', textData.substring(0, 200) + '...');
                    
                    const jsonData = JSON.parse(textData);
                    
                    // Check jika ada file di field "file" (base64 encoded)
                    if (jsonData.file) {
                        console.log(`✨ Found base64 ${formatType.toUpperCase()} in response.file, decoding...`);
                        
                        // Decode base64 menjadi binary
                        const binaryString = atob(jsonData.file);
                        const bytes = new Uint8Array(binaryString.length);
                        for (let i = 0; i < binaryString.length; i++) {
                            bytes[i] = binaryString.charCodeAt(i);
                        }
                        
                        // Determine MIME type berdasarkan format
                        let mimeType = 'application/octet-stream';
                        if (formatType === 'pdf') {
                            mimeType = 'application/pdf';
                        } else if (formatType === 'xlsx') {
                            mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                        } else if (formatType === 'csv') {
                            mimeType = 'text/csv';
                        }
                        
                        // Create blob dari binary
                        const fileBlob = new Blob([bytes], { type: mimeType });
                        console.log(`📦 Blob created: ${mimeType}, size: ${fileBlob.size} bytes`);
                        
                        // Validate PDF jika format PDF
                        if (formatType === 'pdf') {
                            const arrayBuffer = bytes.slice(0, 8).buffer;
                            const view = new Uint8Array(arrayBuffer);
                            const pdfSignature = String.fromCharCode.apply(null, Array.from(view.slice(0, 4)));
                            
                            console.log('🔍 PDF Signature:', pdfSignature);
                            
                            if (pdfSignature !== '%PDF') {
                                console.error('❌ Invalid PDF signature:', pdfSignature);
                                throw new Error('Decoded file is not a valid PDF.');
                            }
                            
                            // Jika isPreview true, return URL untuk preview
                            if (isPreview) {
                                downloadUrl = URL.createObjectURL(fileBlob);
                                console.log('✨ PDF preview URL created from base64:', downloadUrl);
                                return downloadUrl;
                            } else {
                                // Jika isPreview false, auto download
                                downloadUrl = URL.createObjectURL(fileBlob);
                                const link = document.createElement('a');
                                link.href = downloadUrl;
                                const fileName = `report-${new Date().getTime()}.pdf`;
                                link.setAttribute('download', fileName);
                                document.body.appendChild(link);
                                
                                console.log(`⬇️ Triggering PDF download: ${fileName}`);
                                link.click();
                                
                                // Cleanup
                                setTimeout(() => {
                                    if (link.parentNode) document.body.removeChild(link);
                                    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
                                }, 100);
                                
                                console.log(`✨ PDF file downloaded successfully`);
                                showRevoAppToast('success', 'Success', `PDF file downloaded successfully`);
                                return null;
                            }
                        }
                        
                        // Untuk Excel dan CSV, download langsung
                        if (formatType === 'xlsx' || formatType === 'csv') {
                            downloadUrl = URL.createObjectURL(fileBlob);
                            const link = document.createElement('a');
                            link.href = downloadUrl;
                            const fileName = `report-${new Date().getTime()}.${formatType === 'xlsx' ? 'xlsx' : 'csv'}`;
                            link.setAttribute('download', fileName);
                            document.body.appendChild(link);
                            
                            console.log(`⬇️ Triggering download: ${fileName}`);
                            link.click();
                            
                            // Cleanup
                            setTimeout(() => {
                                if (link.parentNode) document.body.removeChild(link);
                                if (downloadUrl) URL.revokeObjectURL(downloadUrl);
                            }, 100);
                            
                            console.log(`✨ ${formatType.toUpperCase()} file downloaded successfully`);
                            showRevoAppToast('success', 'Success', `${formatType.toUpperCase()} file downloaded successfully`);
                            return null;
                        }
                    } 
                    // Check jika ada error message
                    else if (jsonData.message && !jsonData.file) {
                        throw new Error(`Server: ${jsonData.message}`);
                    }
                    // Fallback
                    else {
                        throw new Error('Invalid response format - no file data found');
                    }
                } catch (parseError) {
                    if (parseError.message.startsWith('Server:') || parseError.message.includes('Invalid')) {
                        throw parseError;
                    }
                    console.error('Parse error:', parseError);
                    throw new Error(`Failed to parse server response: ${parseError.message}`);
                }
            }

            // Jika response bukan JSON, treat sebagai binary (langsung file binary)
            if (formatType === 'pdf') {
                if (!contentType.includes('pdf') && !contentType.includes('stream') && !contentType.includes('octet-stream')) {
                    console.error('⚠️ Unexpected content-type for PDF:', contentType);
                    throw new Error(`Expected PDF but got: ${contentType}`);
                }

                // Validate PDF header
                const arrayBuffer = await response.data.slice(0, 8).arrayBuffer();
                const view = new Uint8Array(arrayBuffer);
                const pdfSignature = String.fromCharCode.apply(null, Array.from(view.slice(0, 4)));
                
                if (pdfSignature !== '%PDF') {
                    console.error('❌ Invalid PDF signature:', pdfSignature);
                    throw new Error('Response is not a valid PDF file.');
                }

                // Create blob URL
                downloadUrl = URL.createObjectURL(response.data);
                console.log('✨ PDF preview URL created:', downloadUrl);
                return downloadUrl;
                
            } else if (formatType === 'xlsx' || formatType === 'csv') {
                // Download Excel/CSV binary langsung
                downloadUrl = URL.createObjectURL(response.data);
                const link = document.createElement('a');
                link.href = downloadUrl;
                const fileName = `report-${new Date().getTime()}.${formatType === 'xlsx' ? 'xlsx' : 'csv'}`;
                link.setAttribute('download', fileName);
                document.body.appendChild(link);
                
                console.log(`⬇️ Triggering download: ${fileName}`);
                link.click();
                
                // Cleanup
                setTimeout(() => {
                    if (link.parentNode) document.body.removeChild(link);
                    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
                }, 100);
                
                console.log(`✨ ${formatType.toUpperCase()} file downloaded successfully`);
                showRevoAppToast('success', 'Success', `${formatType.toUpperCase()} file downloaded successfully`);
                return null;
            }
        } catch (error) {
            // Cleanup URL jika ada
            if (downloadUrl) {
                URL.revokeObjectURL(downloadUrl);
            }

            console.error('❌ Export report error:', {
                message: error?.message,
                code: error?.code,
                statusCode: error?.response?.status,
                statusText: error?.response?.statusText,
            });

            let userMessage = error?.message || 'Failed to generate report';
            
            // Parse common errors
            if (error?.response?.status === 404) {
                userMessage = 'API endpoint not found. Please contact support.';
            } else if (error?.response?.status === 500) {
                userMessage = 'Server error. Please try again later.';
            } else if (error?.code === 'ECONNABORTED') {
                userMessage = 'Request timeout. Please try again.';
            }

            showRevoAppToast('error', 'Error', userMessage);
            return null;
        }
    };

    return {
        items, loading, totalRecords, lazyState, selectedItems, createNewData, editMode, editingRow,
        control, errors, handleSubmit,
        setSelectedItems, handleStartNew, onSaveSubmit, handleCancelEditing, handleDeleteBulkRows,
        handleStartEditing, handleDeleteOneRow, onPage, onSort, onFilter,
        handleExportReport
    };
};
