import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRevoAppContext, useMenuPermissions } from '@revoapp/revoapp';
import { addData, deleteSelectedData, getData, updateData, uploadDataBE } from '../redux/color.thunks';
import { resetLazyState, setSelectedColor } from '../redux/color.reducer';
import { base64ToExcel } from '../../../shared/services/base64ToExcel';
import { multipleDeleteMessage } from '../../../shared/services/multipleDeleteMessage';

export const useColor = (menuUrl) => {
    const dispatch = useDispatch();
    const { colors, loading, totalRecords, lazyState } = useSelector((state) => state.color);
    const { showRevoAppToast, showRevoConfirmDialog } = useRevoAppContext();
    const { permissions } = useMenuPermissions(menuUrl);

    // State Internal untuk Form dan UI
    const [createNewData, setCreateNewData] = useState(false);
    const [selectedItems, setSelectedItems] = useState([]);
    const [vcode, setVcode] = useState('');
    const [vdescription, setVdescription] = useState('');
    const [loadingSave, setLoadingSave] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [editingRow, setEditingRow] = useState({ id: null });

    // State untuk validasi
    const [vcodeValid, setVcodeValid] = useState(true);
    const [vdescriptionValid, setVdescriptionValid] = useState(true);

    // Callback untuk memuat data
    const loadData = useCallback(() => {
        dispatch(getData(lazyState));
    }, [dispatch, lazyState]);

    // Multi-Tab Listener
    useEffect(() => {
        const broadcast = new BroadcastChannel('mfe_sample_channel');
        const handleMessage = (event) => {
            if (event.data?.type === 'event.mfe-sample.cabang-dropdown.request-reload-data' && event.data?.payload.sourceTabId === sessionStorage.getItem('tab-id')) {
                loadData();
            }

            if (event.data?.type === 'event.mfe-sample.color.created' && event.data?.payload.sourceTabId !==  sessionStorage.getItem('tab-id')) {
                showRevoConfirmDialog('Multi-Tab', 'Terdapat mutasi data di tab lain, apakah anda ingin melakukan reload data?', () => {
                    loadData();
                });
            }
        };
        broadcast.addEventListener('message', handleMessage);
        return () => {
            broadcast.removeEventListener('message', handleMessage);
            broadcast.close();
        };
    }, []);

    // Multi-Tab Sender
    const sendBroadcast = (type) => {
        const broadcast = new BroadcastChannel('mfe_sample_channel');
        broadcast.postMessage({ type, payload: { sourceTabId:  sessionStorage.getItem('tab-id') } });
        broadcast.close();
    };


    // Template untuk download
    const downloadTemplateData = {
        filename: 'Master-Color-Template',
        header: [
            { header: 'CODE', key: 'vcode', width: 20 },
            { header: 'DESCRIPTION', key: 'vdescription', width: 30 }
        ],
        rows: [
            { vcode: 'ContohKode', vdescription: 'Contoh Deskripsi Warna' }
        ]
    };

    // Efek untuk memuat data saat state lazy berubah
    useEffect(() => {
        loadData();
    }, [lazyState, loadData]);

    // Efek untuk mereset state saat komponen pertama kali dimuat
    useEffect(() => {
        dispatch(resetLazyState());
    }, [dispatch]);

    // Handler untuk menangani error API secara umum
    const handleError = (error) => {
        const message = error?.data?.message || error?.response?.data?.message || error.message;
        showRevoAppToast('error', 'Error', `Terjadi kegagalan. Ket.[${message}]`);
    };

    // Mereset state form
    const resetForm = () => {
        setVcode('');
        setVdescription('');
        setVcodeValid(true);
        setVdescriptionValid(true);
    };

    // Validasi field form
    const validateField = () => {
        const isVcodeValid = vcode && vcode.trim().length > 0;
        const isVdescriptionValid = vdescription && vdescription.trim().length > 0;

        setVcodeValid(isVcodeValid);
        setVdescriptionValid(isVdescriptionValid);

        if (!isVcodeValid) showRevoAppToast('error', 'Error', 'Field Kode Warna wajib diisi');
        if (!isVdescriptionValid) showRevoAppToast('error', 'Error', 'Field Deskripsi wajib diisi');

        return isVcodeValid && isVdescriptionValid;
    };

    // Handler untuk menyimpan data baru
    const onSaveNewData = async () => {
        if (!validateField()) return;
        setLoadingSave(true);
        const bodyData = {
            vcode: vcode,
            vdescription: vdescription,
            rowVersion: '',
            vcreateby: '',
            vmodifiedby: ''
        };

        try {
            await dispatch(addData(bodyData)).unwrap();
            loadData();
            setCreateNewData(false);
            resetForm();
            showRevoAppToast('success', 'Berhasil', 'Tambah data Warna Berhasil');
            sendBroadcast('event.mfe-sample.color.created');
        } catch (error) {
            handleError(error);
        } finally {
            setLoadingSave(false);
        }
    };

    // Handler untuk menghapus satu baris data
    const deleteTOP = async (data) => {
        setLoadingSave(true);
        try {
            await dispatch(deleteSelectedData([data])).unwrap();
            loadData();
            showRevoAppToast('success', 'Berhasil', 'Hapus data Warna Berhasil');
        } catch (error) {
            handleError(error);
        } finally {
            setLoadingSave(false);
        }
    };

    // Handler untuk menghapus data yang dipilih
    const onDeleteSelected = async () => {
        try {
            await dispatch(deleteSelectedData(selectedItems)).unwrap();
            loadData();
            setSelectedItems([]);
            showRevoAppToast('success', 'Berhasil', 'Hapus data Warna Berhasil');
        } catch (error) {
            handleError(error);
        }
    };

    // Handler untuk menyimpan data yang diedit
    const onSaveEditing = async () => {
        if (!validateField()) return;
        setLoadingSave(true);
        try {
            const bodyData = {
                ...editingRow,
                vcode,
                vdescription,
            };
            await dispatch(updateData({ id: editingRow.id, data: bodyData })).unwrap();
            loadData();
            setEditMode(false);
            setEditingRow({ id: null });
            resetForm();
            showRevoAppToast('success', 'Berhasil', 'Update data Warna Berhasil');
        } catch (error) {
            handleError(error);
        } finally {
            setLoadingSave(false);
        }
    };

    // Handler untuk upload file
    const onUpload = async (data) => {
        const dataUpload = {
            fileName: data.fileName,
            fileType: data.fileType,
            fileExtension: data.fileExtension,
            fileBase64: data.base64Data
        };
        try {
            await dispatch(uploadDataBE(dataUpload)).unwrap();
            showRevoAppToast('success', 'Berhasil', 'Unggah File Warna Berhasil');
            loadData();
        } catch (error) {
            const base64Data = error?.data?.file;
            if (base64Data) {
                const fileName = `Master-Color-InvalidUpload-${new Date().toISOString().split('T')[0]}.xlsx`;
                base64ToExcel(base64Data, fileName);
                showRevoAppToast('error', 'Error', `Proses Unggah File tidak berhasil.[Ket. ${error?.data?.message}]`);
            } else {
                handleError(error);
            }
        }
    };

    // Handler untuk ekspor data
    const onExportData = async (selectedOnly = false) => {
        try {
            const dataToExport = selectedOnly ? selectedItems : (await dispatch(getData({ ...lazyState, rows: totalRecords })).unwrap()).result;
            if (dataToExport && dataToExport.length > 0) {
                return {
                    filename: 'Master-Color-Export',
                    header: [
                        { header: 'CODE', key: 'vcode', width: 20 },
                        { header: 'DESCRIPTION', key: 'vdescription', width: 30 }
                    ],
                    rows: dataToExport
                };
            }
            showRevoAppToast('error', 'Error', 'Tidak ada data untuk diekspor');
            return null;
        } catch (err) {
            handleError(err);
        } finally {
            if (!selectedOnly) loadData();
        }
    };

    // Handler UI: Memulai mode edit
    const handleStartEditing = (rowData) => {
        setEditMode(true);
        setVcode(rowData.vcode);
        setVdescription(rowData.vdescription);
        setEditingRow(rowData);
        dispatch(setSelectedColor(rowData));
    };

    // Handler UI: Membatalkan mode edit/tambah
    const handleCancelEditing = () => {
        setEditMode(false);
        setEditingRow({ id: null });
        resetForm();
        dispatch(setSelectedColor(null));
    };

    // Handler UI: Memulai mode tambah data baru
    const handleStartNew = (isNewMode) => {
        setCreateNewData(isNewMode);
        resetForm();
    };

    return {
        colors,
        loading,
        totalRecords,
        lazyState,
        permissions,
        createNewData,
        selectedItems,
        setSelectedItems,
        vcode,
        setVcode,
        vdescription,
        setVdescription,
        loadingSave,
        editMode,
        setEditMode,
        editingRow,
        vcodeValid,
        vdescriptionValid,
        onSaveNewData,
        onDeleteSelected,
        deleteTOP,
        onSaveEditing,
        handleCancelEditing,
        handleStartNew,
        handleStartEditing,
        onUpload,
        onExportData,
        showRevoConfirmDialog,
        multipleDeleteMessage,
        downloadTemplateData
    };
};
