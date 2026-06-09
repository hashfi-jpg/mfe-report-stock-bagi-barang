import { renderHook, act, waitFor } from '@testing-library/react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useRevoAppContext } from '@revoapp/revoapp';
import { useLandingDivision } from '../../../../src/entities/division/hooks/useLandingDivision';
import { deleteData, getData } from '../../../../src/entities/division/redux/division.thunks';
import { resetLazyState, setLazyState } from '../../../../src/entities/division/redux/division.reducer';

// Mock dependensi eksternal
jest.mock('react-redux', () => ({
    useDispatch: jest.fn(),
    useSelector: jest.fn(),
}));
jest.mock('react-router-dom', () => ({
    useNavigate: jest.fn(),
}));
jest.mock('@revoapp/revoapp', () => ({
    useRevoAppContext: jest.fn(),
}));
jest.mock('../../../../src/entities/division/redux/division.thunks', () => ({
    getData: jest.fn(),
    deleteData: jest.fn(),
}));
jest.mock('../../../../src/entities/division/redux/division.reducer', () => ({
    setLazyState: jest.fn(),
    resetLazyState: jest.fn(),
}));

const mockDispatch = jest.fn();
const mockNavigate = jest.fn();
const mockShowRevoAppToast = jest.fn();

describe('useLandingDivision Hook', () => {
    beforeEach(() => {
        // Reset semua mock sebelum setiap test
        jest.clearAllMocks();

        // Atur mock dispatch untuk mengembalikan objek dengan metode unwrap
        mockDispatch.mockImplementation((action) => {
            if (typeof action === 'function') {
                // Untuk thunks, kembalikan promise-like object dengan unwrap
                return Promise.resolve({
                    unwrap: () => Promise.resolve(action.payload || {}),
                });
            }
            // Untuk action biasa, cukup kembalikan action-nya
            return action;
        });

        useDispatch.mockReturnValue(mockDispatch);
        useNavigate.mockReturnValue(mockNavigate);
        useRevoAppContext.mockReturnValue({ showRevoAppToast: mockShowRevoAppToast });
        getData.mockImplementation((payload) => ({ type: 'division/getAll/pending', payload }));
        deleteData.mockImplementation((payload) => ({ type: 'division/delete/pending', payload }));
    });

    it('should initialize and fetch data on mount', async () => {
        useSelector.mockReturnValue({
            items: [],
            loading: false,
            totalRecords: 0,
            lazyState: { first: 0, rows: 10, page: 1, filters: {} },
        });

        renderHook(() => useLandingDivision());

        // Harusnya dispatch resetLazyState lalu getData
        expect(mockDispatch).toHaveBeenCalledWith(resetLazyState());
        await waitFor(() => {
            expect(getData).toHaveBeenCalledWith({ first: 0, rows: 10, page: 1, filters: {} });
        });
    });

    it('should handle page change correctly', () => {
        useSelector.mockReturnValue({ lazyState: { first: 0, rows: 10, page: 1 } });
        const { result } = renderHook(() => useLandingDivision());

        act(() => {
            result.current.handlePageChange({ first: 10, rows: 10, page: 1 });
        });

        expect(mockDispatch).toHaveBeenCalledWith(setLazyState({ first: 10, rows: 10, page: 2 }));
    });

    it('should handle sort change correctly for ascending', () => {
        useSelector.mockReturnValue({ lazyState: {} });
        const { result } = renderHook(() => useLandingDivision());

        act(() => {
            result.current.handleSortChange({ sortField: 'nama', sortOrder: 1 });
        });

        expect(mockDispatch).toHaveBeenCalledWith(setLazyState({ sortField: 'nama', sortOrder: 'asc' }));
    });

    it('should handle sort change correctly for descending', () => {
        useSelector.mockReturnValue({ lazyState: {} });
        const { result } = renderHook(() => useLandingDivision());

        act(() => {
            result.current.handleSortChange({ sortField: 'kode', sortOrder: -1 });
        });

        expect(mockDispatch).toHaveBeenCalledWith(setLazyState({ sortField: 'kode', sortOrder: 'desc' }));
    });

    it('should handle filter change correctly', () => {
        useSelector.mockReturnValue({ lazyState: { first: 10, page: 2 } });
        const { result } = renderHook(() => useLandingDivision());
        const mockFilters = { name: { value: 'test', matchMode: 'contains' } };

        act(() => {
            result.current.handleFilterChange({ filters: mockFilters });
        });

        expect(mockDispatch).toHaveBeenCalledWith(setLazyState({ first: 0, page: 1, filters: mockFilters }));
    });

    it('should update selected items on selection change', () => {
        useSelector.mockReturnValue({ lazyState: {} });
        const { result } = renderHook(() => useLandingDivision());
        const mockSelection = [{ id: 'div-1' }];

        act(() => {
            result.current.handleSelectionChange({ value: mockSelection });
        });

        expect(result.current.selectedItems).toEqual(mockSelection);
    });


    it('should call navigate on handleNavigate', () => {
        useSelector.mockReturnValue({ lazyState: {} });
        const { result } = renderHook(() => useLandingDivision());

        act(() => {
            result.current.handleNavigate('new');
        });

        expect(mockNavigate).toHaveBeenCalledWith('new');
    });

    it('should set single item to delete', () => {
        useSelector.mockReturnValue({ lazyState: {} });
        const { result } = renderHook(() => useLandingDivision());
        const item = { id: 'div-1', nama: 'IT Division' };

        act(() => {
            result.current.prepareSingleDelete(item);
        });

        expect(result.current.itemToDelete).toEqual({
            items: [item],
            message: `Yakin ingin menghapus ${item.nama}?`
        });
    });

    it('should set multiple items to delete', () => {
        useSelector.mockReturnValue({ lazyState: {} });
        const { result } = renderHook(() => useLandingDivision());
        const items = [{ id: 'div-1', nama: 'IT' }, { id: 'div-2', nama: 'HR' }];

        act(() => {
            result.current.setSelectedItems(items);
        });

        act(() => {
            result.current.prepareBulkDelete();
        });

        expect(result.current.itemToDelete.items).toEqual(items);
        // Anda dapat menambahkan ekspektasi yang lebih spesifik untuk pesan jika diperlukan
        expect(result.current.itemToDelete.message).toContain('Apakah Anda yakin ingin menghapus IT, dan HR?');
    });


    it('should handle single item deletion successfully', async () => {
        useSelector.mockReturnValue({ lazyState: {} });
        deleteData.mockImplementation(() => ({
            unwrap: () => Promise.resolve(),
        }));

        const { result } = renderHook(() => useLandingDivision());

        act(() => {
            result.current.prepareSingleDelete({ id: 'div-1', nama: 'IT Division' });
        });

        await act(async () => {
            await result.current.confirmDelete();
        });

        expect(deleteData).toHaveBeenCalledWith(['div-1']);
        expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', '1 data berhasil dihapus');
        expect(result.current.itemToDelete).toBeNull();
    });

    it('should handle multiple item deletion successfully', async () => {
        useSelector.mockReturnValue({ lazyState: {} });
        deleteData.mockImplementation(() => ({
            unwrap: () => Promise.resolve(),
        }));

        const { result } = renderHook(() => useLandingDivision());

        act(() => {
            result.current.setSelectedItems([{ id: 'div-1', nama: 'IT Division' }, { id: 'div-2', nama: 'HR Division' }]);
        });

        act(() => {
            result.current.prepareBulkDelete();
        });

        await act(async () => {
            await result.current.confirmDelete();
        });

        expect(deleteData).toHaveBeenCalledWith(['div-1', 'div-2']);
        expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', '2 data berhasil dihapus');
        expect(result.current.itemToDelete).toBeNull();
        expect(result.current.selectedItems).toEqual([]);
    });

    it('should show error toast on deletion failure', async () => {
        useSelector.mockReturnValue({ lazyState: {} });
        deleteData.mockImplementation(() => ({
            unwrap: () => Promise.reject(new Error('API Error')),
        }));

        const { result } = renderHook(() => useLandingDivision());

        act(() => {
            result.current.prepareSingleDelete({ id: 'div-1', nama: 'IT Division' });
        });

        await act(async () => {
            await result.current.confirmDelete();
        });

        expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Gagal menghapus data');
    });

    it('should not proceed with deletion if itemToDelete is null', async () => {
        useSelector.mockReturnValue({ lazyState: {} });
        const { result } = renderHook(() => useLandingDivision());

        await act(async () => {
            await result.current.confirmDelete();
        });

        expect(deleteData).not.toHaveBeenCalled();
    });
});