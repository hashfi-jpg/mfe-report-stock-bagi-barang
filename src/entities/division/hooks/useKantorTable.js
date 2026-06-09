import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form'; // <-- Import useForm
import { useRevoAppContext } from '@revoapp/revoapp';
import { multipleDeleteMessage } from '../../../shared/services/multipleDeleteMessage';
import { useDispatch, useSelector } from 'react-redux';
import { createDataKantor, deleteDataKantor, getDataKantor, updateDataKantor } from '../redux/kantor.thunks';
import { setLazyState } from '../redux/kantor.reducer';

export const useKantorTable = (divisionId, useMemoryMode, memoryData, setKantorInMemory) => {
    const { showRevoConfirmDialog, showRevoAppToast } = useRevoAppContext();
    const dispatch = useDispatch();
    const kantorRedux = useSelector((state) => state.kantor);

    const { lazyState, kantors, loading, error, totalRecords } = kantorRedux;

    const [selectedItems, setSelectedItems] = useState([]);
    const [createNewData, setCreateNewData] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [editingRow, setEditingRow] = useState({ id: null });

    // --- Inisialisasi React Hook Form ---
    const { control, handleSubmit, reset, formState: { errors } } = useForm({
        mode: 'onChange',
        defaultValues: {
            namaKantor: '',
            isPrimary: false,
            alamat: '',
            nomorTelepon: '',
        }
    });

    const loadData = useCallback(() => {
        if (divisionId && !useMemoryMode) {
            dispatch(getDataKantor({ params: lazyState, divisionId: divisionId }));
        }
    }, [divisionId, useMemoryMode, lazyState, dispatch]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // --- Logika Submit Form ---
    const onValidSubmit = async (formData) => {
        // Check kantor hanya punya satu primary
        const idPrimary = memoryData.find(item => item.isPrimary)?.id;
        console.log('ID PRIMARY: ', idPrimary);

        // Logika untuk membuat data baru
        if (createNewData) {
            if (formData.isPrimary && idPrimary !== formData.id && idPrimary) {
                showRevoAppToast('error', 'Error', 'Kantor hanya dan harus memiliki satu primary');
                return;
            }

            if (useMemoryMode) {
                const newId = `new-${memoryData.length + 1}`;
                formData.id = newId;
                setKantorInMemory(prev => [formData, ...prev]);
            } else {
                const payload = { ...formData, idDivisi: divisionId };
                await dispatch(createDataKantor({ data: payload })).unwrap();
                showRevoAppToast('success', 'Berhasil', 'Data Kantor Berhasil Ditambahkan');
                loadData();
            }
            setCreateNewData(false);
        }

        // Logika untuk mengedit data
        if (editMode) {
            const updatedData = { id: editingRow.id, ...formData, idDivisi: divisionId };

            if (useMemoryMode) {
                if (formData.isPrimary && idPrimary !== formData.id && idPrimary) {
                    showRevoAppToast('error', 'Error', 'Kantor hanya dan harus memiliki satu primary');
                    return;
                }
                setKantorInMemory(prev => {
                    const others = prev.filter(item => item.id !== editingRow.id);
                    return [updatedData, ...others]; // pindahkan yang diedit ke awal
                });
            } else {
                await dispatch(updateDataKantor({ id: updatedData.id, data: updatedData })).unwrap();
                showRevoAppToast('success', 'Berhasil', 'Data Kantor Berhasil Diubah');
                loadData();
            }
            setEditMode(false);
            setEditingRow({ id: null });
        }

        reset({
            namaKantor: '',
            isPrimary: false,
            alamat: '',
            nomorTelepon: '',
        });
    };

    // --- Handler untuk interaksi UI ---
    const handleStartNew = (isNewMode) => {
        setCreateNewData(isNewMode);
        setEditMode(false);
        setEditingRow({ id: null });
        reset({
            namaKantor: '',
            isPrimary: false,
            alamat: '',
            nomorTelepon: '',
        });
    };

    const handleStartEditing = (rowData) => {
        setEditMode(true);
        setEditingRow(rowData);
        setCreateNewData(false);
        reset(rowData); // Isi form dengan data dari baris yang dipilih
    };

    const handleCancelEditing = () => {
        setEditMode(false);
        setEditingRow({ id: null });
        reset({
            namaKantor: '',
            isPrimary: false,
            alamat: '',
            nomorTelepon: '',
        });
    };

    // --- Handler untuk hapus data (tetap sama) ---
    const deleteSingleItem = async (data) => {
        if (useMemoryMode){
            setKantorInMemory((prevData) => prevData.filter((item) => item.id !== data.id));
        } else {
            dispatch(deleteDataKantor({ ids: [data.id]}));
            showRevoAppToast('success', 'Berhasil', 'Data Kantor berhasil dihapus');
            loadData();
        }
    };

    const deleteMultipleItems = async () => {
        if (useMemoryMode){
            setKantorInMemory(prev => prev.filter((item) => !selectedItems.includes(item)));
        } else {
            dispatch(deleteDataKantor({ ids: selectedItems.map(item => item.id) }));
            showRevoAppToast('success', 'Berhasil', 'Data Kantor yang dipilih berhasil dihapus');
            loadData();
        }
        setSelectedItems([]);
    };

    const handleDeleteBulkRows = () => {
        showRevoConfirmDialog('Konfirmasi Hapus', multipleDeleteMessage(selectedItems, 'namaKantor', 'Kantor'), deleteMultipleItems);
    };

    const handleDeleteOneRow = (data) => {
        showRevoConfirmDialog('Konfirmasi Hapus', `Apakah Anda yakin ingin menghapus: ${data?.namaKantor}?`, () => deleteSingleItem(data));
    };

    return {
        // State & data dari Redux
        dataLazy: useMemoryMode ? setKantorInMemory : kantors,
        loadingLazy: loading,
        errorLazy: error,
        totalRecordsLazy: totalRecords,
        lazyState,
        perPageAllowed: [10, 25, 50, 100],
        onPageLazy: (e) => dispatch(setLazyState({ ...lazyState, first: e.first, rows: e.rows, page: e.page })),
        onSortLazy: (e) => dispatch(setLazyState({ ...lazyState, sortField: e.sortField, sortOrder: e.sortOrder === 1 ? 'asc' : 'desc' })),
        onFilterLazy: (e) => dispatch(setLazyState({ ...lazyState, first: 0, page: 1, filters: e.filters })),

        // State & handler untuk form
        control,
        errors,
        createNewData,
        editMode,
        editingRow,
        handleSubmit: handleSubmit(onValidSubmit), // Bungkus onValidSubmit dengan handleSubmit
        handleStartNew,
        handleStartEditing,
        handleCancelEditing,

        // Handler untuk hapus
        handleDeleteBulkRows,
        handleDeleteOneRow,

        // Manajemen seleksi baris
        selectedItems,
        setSelectedItems,
    };
};