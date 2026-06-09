import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { useRevoAppContext } from '@revoapp/revoapp';
import { createData, deleteData, getById, updateData } from '../redux/division.thunks';
import { createDataKantor, getDataKantorByDivisionId } from '../redux/kantor.thunks'; // Pastikan ini di-import

export const useFormDivision = ({ mode, id, setActiveIndex }) => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { showRevoAppToast } = useRevoAppContext();
    const [pageTitle, setPageTitle] = useState('Division');
    const [loading, setLoading] = useState(false);
    const [loadingSubmit, setLoadingSubmit] = useState(false);
    const [loadingDelete, setLoadingDelete] = useState(false);
    const [showCancel, setShowCancel] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const [kantorInMemory, setKantorInMemory] = useState([]);

    const {
        control,
        handleSubmit,
        reset,
        trigger,
        formState: { errors, isValid, isDirty }
    } = useForm({
        defaultValues: {
            id: '',
            kode: '',
            nama: '',
            deskripsi: '',
            kepalaDivisi: '',
            lokasiKantor: '',
            status: 'Aktif',
            tanggalDidirikan: null,
            rowVersion: ''
        }
    });

    useEffect(() => {
        if (mode === 'create') setPageTitle('Create Division');
        if (id && (mode === 'edit' || mode === 'view')) {
            setLoading(true);
            // Get data Divisions
            dispatch(getById(id))
                .unwrap()
                .then((data) => {
                    const formattedData = {
                        ...data,
                        tanggalDidirikan: data.tanggalDidirikan ? new Date(data.tanggalDidirikan) : null
                    };
                    reset(formattedData);
                    setPageTitle(`${mode === 'edit' ? 'Edit' : 'View'} Division`);

                    console.log('formattedData: ', formattedData);
                })
                .catch(() => showRevoAppToast('error', 'Error', 'Gagal memuat data.'))
                .finally(() => setLoading(false));

            // Get Kantor Memory
            dispatch(getDataKantorByDivisionId(id))
                .unwrap()
                .then((data) => {
                    console.log('data kantor: ', data.data);
                    setKantorInMemory(data.data);
                })
                .catch(() => showRevoAppToast('error', 'Error', 'Gagal memuat data.'))
                .finally(() => setLoading(false));
        }
    }, [id, mode, dispatch, reset, showRevoAppToast]);

    const onSubmit = async (data) => {
        // Cek validitas form sebelum submit
        if (!isValid) {
            setActiveIndex(0);
            showRevoAppToast('error', 'Error', 'Harap isi semua field yang wajib diisi.');

            setTimeout(() => {
                trigger();
            }, 100);

            return;
        }

        if (kantorInMemory.length === 0) {
            setActiveIndex(1);
            showRevoAppToast('error', 'Error', 'Kantor belum diisi.');
            return;
        }

        const primaryKantorCount = kantorInMemory.filter(item => item.isPrimary).length;
        if (primaryKantorCount === 0) {
            setActiveIndex(1);
            showRevoAppToast('error', 'Error', 'Kantor wajib memiliki primary.');
            return;
        }

        setLoadingSubmit(true);
        // PERBAIKAN: Gunakan nama variabel yang benar (data, bukan divisionPayload)
        const divisionPayload = {
            ...data,
            tanggalDidirikan: data.tanggalDidirikan ? data.tanggalDidirikan.toISOString().split('T')[0] : null
        };

        delete divisionPayload.id;

        try {
            if (mode === 'create') {
                const createResult = await dispatch(createData(divisionPayload)).unwrap();
                const newDivisionId = createResult.id;

                if (newDivisionId && kantorInMemory.length > 0) {
                    const kantorPromises = kantorInMemory.map((kantor) => {
                        const kantorPayload = { ...kantor, idDivisi: newDivisionId };
                        delete kantorPayload.id;
                        return dispatch(createDataKantor({ data: kantorPayload }));
                    });
                    await Promise.all(kantorPromises);
                }
                showRevoAppToast('success', 'Berhasil', 'Data divisi dan kantor berhasil dibuat');
            } else {
                await dispatch(updateData({ id, data: divisionPayload })).unwrap();
                showRevoAppToast('success', 'Berhasil', 'Data divisi berhasil diperbarui');
            }
            navigate('/app/sample/division');
        } catch (err) {
            console.error('Error ketika menyimpan data:', err);
            showRevoAppToast('error', 'Error', `Gagal menyimpan data.`);
        } finally {
            setLoadingSubmit(false);
        }
    };

    const handleDelete = async () => {
        setLoadingDelete(true);
        try {
            await dispatch(deleteData([id])).unwrap();
            showRevoAppToast('success', 'Berhasil', 'Data berhasil dihapus');
            navigate('/app/sample/division');
        } catch (error) {
            console.error('Error ketika menghapus data:', error);
            showRevoAppToast('error', 'Error', 'Gagal menghapus data');
        } finally {
            setLoadingDelete(false);
        }
    };

    const handleNavigateBack = () => navigate('/app/sample/division');
    const handleNavigateToEdit = () => navigate(`/app/sample/division/edit/${id}`);

    return {
        isDirty,
        pageTitle,
        control,
        errors,
        loading,
        loadingSubmit,
        loadingDelete,
        kantorInMemory,
        setKantorInMemory,
        handleSubmit: handleSubmit(onSubmit),
        handleDelete,
        handleNavigateBack,
        handleNavigateToEdit,
        showCancel,
        setShowCancel,
        showDeleteConfirm,
        setShowDeleteConfirm
    };
};
