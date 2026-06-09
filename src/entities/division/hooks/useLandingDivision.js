import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useRevoAppContext } from '@revoapp/revoapp';
import { deleteData, getData } from '../redux/division.thunks';
import { multipleDeleteMessage } from '../../../shared/services/multipleDeleteMessage';
import { resetLazyState, setLazyState } from '../redux/division.reducer';

export const useLandingDivision = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { showRevoAppToast } = useRevoAppContext();
    const { items, loading, totalRecords, lazyState } = useSelector((state) => state.division);

    const [selectedItems, setSelectedItems] = useState([]);
    const [itemToDelete, setItemToDelete] = useState(null);

    useEffect(() => {
        dispatch(resetLazyState());
    }, [dispatch]);
    useEffect(() => {
        dispatch(getData(lazyState));
    }, [lazyState, dispatch]);

    const handlePageChange = (e) =>
        dispatch(
            setLazyState({
                ...lazyState,
                first: e.first,
                rows: e.rows,
                page: e.page + 1
            })
        );
    const handleSortChange = (e) =>
        dispatch(
            setLazyState({
                ...lazyState,
                sortField: e.sortField,
                sortOrder: e.sortOrder === 1 ? 'asc' : 'desc'
            })
        );
    const handleFilterChange = (e) => dispatch(setLazyState({ ...lazyState, first: 0, page: 1, filters: e.filters }));
    const handleSelectionChange = (e) => setSelectedItems(e.value);

    const handleNavigate = (path) => navigate(path);

    const prepareSingleDelete = (item) =>
        setItemToDelete({
            items: [item],
            message: `Yakin ingin menghapus ${item.nama}?`
        });
    const prepareBulkDelete = () =>
        setItemToDelete({
            items: selectedItems,
            message: multipleDeleteMessage(selectedItems, 'nama', 'Division')
        });

    const confirmDelete = async () => {
        if (!itemToDelete) return;
        const idsToDelete = itemToDelete.items.map((item) => item.id);
        try {
            await dispatch(deleteData(idsToDelete)).unwrap();
            showRevoAppToast('success', 'Berhasil', `${idsToDelete.length} data berhasil dihapus`);
            setItemToDelete(null);
            setSelectedItems([]);
        } catch (error) {
            console.error('Error ketika menghapus data:', error);
            showRevoAppToast('error', 'Error', 'Gagal menghapus data');
        }
    };

    return {
        items,
        loading,
        totalRecords,
        lazyState,
        selectedItems,
        setSelectedItems,
        itemToDelete,
        setItemToDelete,
        handleNavigate,
        prepareSingleDelete,
        prepareBulkDelete,
        confirmDelete,
        handlePageChange,
        handleSortChange,
        handleFilterChange,
        handleSelectionChange
    };
};
