import { renderHook, act, waitFor } from '@testing-library/react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { useRevoAppContext } from '@revoapp/revoapp';
import { useKantorTable } from '../../../../src/entities/division/hooks/useKantorTable';
import { createDataKantor, deleteDataKantor, getDataKantor, updateDataKantor } from '../../../../src/entities/division/redux/kantor.thunks';
import { setLazyState } from '../../../../src/entities/division/redux/kantor.reducer';

// Mock all external dependencies
jest.mock('react-redux', () => ({
    useDispatch: jest.fn(),
    useSelector: jest.fn(),
}));

jest.mock('react-hook-form', () => ({
    useForm: jest.fn(),
}));

jest.mock('@revoapp/revoapp', () => ({
    useRevoAppContext: jest.fn(),
}));

jest.mock('../../../../src/entities/division/redux/kantor.thunks', () => ({
    getDataKantor: jest.fn(),
    createDataKantor: jest.fn(),
    updateDataKantor: jest.fn(),
    deleteDataKantor: jest.fn(),
}));

jest.mock('../../../../src/entities/division/redux/kantor.reducer', () => ({
    setLazyState: jest.fn((payload) => ({ type: 'kantor/setLazyState', payload })),
}));


// --- Mock Implementations ---
const mockDispatch = jest.fn();
const mockShowRevoConfirmDialog = jest.fn();
const mockShowRevoAppToast = jest.fn();
const mockSetKantorInMemory = jest.fn();

// Mock react-hook-form
const mockControl = {};
const mockHandleSubmit = jest.fn((callback) => (data) => callback(data));
const mockReset = jest.fn();
const mockFormState = { errors: {} };


describe('useKantorTable Hook', () => {
    beforeEach(() => {
        jest.clearAllMocks();

        // --- THE CORRECTED FIX ---
        // We mock what `dispatch` returns. When a thunk is dispatched,
        // the returned object has an `unwrap` method.
        // This is the simplest and most direct way to mock it.
        mockDispatch.mockReturnValue({
            unwrap: () => Promise.resolve({}),
        });

        useDispatch.mockReturnValue(mockDispatch);

        // Mock the thunk action creators to simply return a descriptive object or function.
        // This allows us to verify they were called with the correct arguments.
        getDataKantor.mockImplementation(payload => ({ type: 'kantor/getData/pending', payload }));
        createDataKantor.mockImplementation(payload => ({ type: 'kantor/create/pending', payload }));
        updateDataKantor.mockImplementation(payload => ({ type: 'kantor/update/pending', payload }));
        deleteDataKantor.mockImplementation(payload => ({ type: 'kantor/delete/pending', payload }));

        // Other mocks remain the same
        useSelector.mockReturnValue({
            lazyState: { first: 0, rows: 10, page: 1, filters: {} },
            kantors: [],
            loading: false,
            error: null,
            totalRecords: 0,
        });
        useRevoAppContext.mockReturnValue({
            showRevoConfirmDialog: mockShowRevoConfirmDialog,
            showRevoAppToast: mockShowRevoAppToast,
        });
        useForm.mockReturnValue({
            control: mockControl,
            handleSubmit: mockHandleSubmit,
            reset: mockReset,
            formState: mockFormState,
        });
    });

    // =================================================================
    // ==                         REDUX MODE                          ==
    // =================================================================
    describe('Redux Mode (useMemoryMode = false)', () => {
        const divisionId = 'div-redux-1';

        it('should load data on mount', () => {
            renderHook(() => useKantorTable(divisionId, false, [], mockSetKantorInMemory));
            expect(mockDispatch).toHaveBeenCalledWith(getDataKantor({ params: expect.any(Object), divisionId }));
        });

        it('should create new data successfully', async () => {
            const { result } = renderHook(() => useKantorTable(divisionId, false, [], mockSetKantorInMemory));
            const newKantor = { namaKantor: 'Kantor Baru', isPrimary: true };

            act(() => result.current.handleStartNew(true));
            await act(async () => await result.current.handleSubmit(newKantor));

            expect(mockDispatch).toHaveBeenCalledWith(createDataKantor({ data: { ...newKantor, idDivisi: divisionId } }));
            await waitFor(() => {
                expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', 'Data Kantor Berhasil Ditambahkan');
            });
            expect(mockReset).toHaveBeenCalled();
        });

        it('should update data successfully', async () => {
            const { result } = renderHook(() => useKantorTable(divisionId, false, [], mockSetKantorInMemory));
            const existingKantor = { id: 'k-1', namaKantor: 'Kantor Lama' };
            const updatedData = { namaKantor: 'Kantor Terupdate' };

            act(() => result.current.handleStartEditing(existingKantor));
            await act(async () => await result.current.handleSubmit(updatedData));

            expect(mockDispatch).toHaveBeenCalledWith(updateDataKantor({ id: 'k-1', data: { id: 'k-1', ...updatedData, idDivisi: divisionId } }));
            await waitFor(() => {
                expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', 'Data Kantor Berhasil Diubah');
            });
            expect(result.current.editMode).toBe(false);
            expect(mockReset).toHaveBeenCalled();
        });

        it('should delete a single item', async () => {
            const { result } = renderHook(() => useKantorTable(divisionId, false, [], mockSetKantorInMemory));
            const itemToDelete = { id: 'k-1', namaKantor: 'Kantor Hapus' };

            mockShowRevoConfirmDialog.mockImplementation((title, msg, onAccept) => onAccept());

            act(() => result.current.handleDeleteOneRow(itemToDelete));

            await waitFor(() => {
                expect(mockDispatch).toHaveBeenCalledWith(deleteDataKantor({ ids: ['k-1'] }));
                expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', 'Data Kantor berhasil dihapus');
            });
        });

        it('should delete multiple items', async () => {
            const { result } = renderHook(() => useKantorTable(divisionId, false, [], mockSetKantorInMemory));
            const selected = [{ id: 'k-1' }, { id: 'k-2' }];

            mockShowRevoConfirmDialog.mockImplementation((title, msg, onAccept) => onAccept());

            act(() => result.current.setSelectedItems(selected));
            act(() => result.current.handleDeleteBulkRows());

            await waitFor(() => {
                expect(mockDispatch).toHaveBeenCalledWith(deleteDataKantor({ ids: ['k-1', 'k-2'] }));
                expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', 'Data Kantor yang dipilih berhasil dihapus');
            });
            expect(result.current.selectedItems).toEqual([]);
        });
    });

    // Tests for In-Memory Mode and General UI Logic remain the same...
    // They should now pass without the 'unwrap' error.
    describe('In-Memory Mode (useMemoryMode = true)', () => {
        const memoryData = [
            { id: 'mem-1', namaKantor: 'Kantor Pusat', isPrimary: true, alamat: 'Jl. Sudirman', nomorTelepon: '123' },
            { id: 'mem-2', namaKantor: 'Kantor Cabang', isPrimary: false, alamat: 'Jl. Thamrin', nomorTelepon: '456' }
        ];

        it('should not load data on mount', () => {
            renderHook(() => useKantorTable('div-mem-1', true, memoryData, mockSetKantorInMemory));
            expect(getDataKantor).not.toHaveBeenCalled();
        });

        it('should create new data in memory', async () => {
            const { result } = renderHook(() => useKantorTable('div-mem-1', true, memoryData, mockSetKantorInMemory));
            const newKantor = { namaKantor: 'Kantor Virtual', isPrimary: false };

            act(() => result.current.handleStartNew(true));
            await act(async () => await result.current.handleSubmit(newKantor));

            expect(mockSetKantorInMemory).toHaveBeenCalled();
            const updaterFn = mockSetKantorInMemory.mock.calls[0][0];
            const updatedState = updaterFn(memoryData);
            expect(updatedState[0]).toMatchObject(newKantor);
            expect(updatedState.length).toBe(memoryData.length + 1);
        });

        it('should show error when creating a second primary kantor', async () => {
            const { result } = renderHook(() => useKantorTable('div-mem-1', true, memoryData, mockSetKantorInMemory));
            const newKantor = { namaKantor: 'Kantor Primary Baru', isPrimary: true };

            act(() => result.current.handleStartNew(true));
            await act(async () => await result.current.handleSubmit(newKantor));

            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Kantor hanya dan harus memiliki satu primary');
            expect(mockSetKantorInMemory).not.toHaveBeenCalled();
        });

        it('should update data in memory', async () => {
            const { result } = renderHook(() => useKantorTable('div-mem-1', true, memoryData, mockSetKantorInMemory));
            const kantorToEdit = memoryData[1]; // Kantor Cabang
            const updatedFields = { namaKantor: 'Kantor Cabang Direnovasi' };

            act(() => result.current.handleStartEditing(kantorToEdit));
            await act(async () => await result.current.handleSubmit(updatedFields));

            expect(mockSetKantorInMemory).toHaveBeenCalled();
            const updaterFn = mockSetKantorInMemory.mock.calls[0][0];
            const updatedState = updaterFn(memoryData);
            expect(updatedState[0].namaKantor).toBe('Kantor Cabang Direnovasi');
        });

        it('should show error when updating division when 2 primary kantor exist', async () => {
            const { result } = renderHook(() => useKantorTable('div-mem-1', true, memoryData, mockSetKantorInMemory));
            const kantorToEdit = memoryData[1]; // Kantor Cabang
            const updatedFields = { namaKantor: 'Kantor Cabang Dimodifikasi', isPrimary: true };

            act(() => result.current.handleStartEditing(kantorToEdit));
            await act(async () => await result.current.handleSubmit(updatedFields));

            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Kantor hanya dan harus memiliki satu primary');
            expect(mockSetKantorInMemory).not.toHaveBeenCalled();
        });

        it('should delete single item in memory', () => {
            mockShowRevoConfirmDialog.mockImplementation((title, msg, onAccept) => onAccept());
            const { result } = renderHook(() => useKantorTable('div-mem-1', true, memoryData, mockSetKantorInMemory));

            act(() => result.current.handleDeleteOneRow(memoryData[0]));

            expect(mockSetKantorInMemory).toHaveBeenCalled();
            const updaterFn = mockSetKantorInMemory.mock.calls[0][0];
            const updatedState = updaterFn(memoryData);
            expect(updatedState.length).toBe(memoryData.length - 1);
            expect(updatedState.find(item => item.id === memoryData[0].id)).toBeUndefined();
        });

        it('should delete multiple items in memory', () => {
            mockShowRevoConfirmDialog.mockImplementation((title, msg, onAccept) => onAccept());
            const { result } = renderHook(() => useKantorTable('div-mem-1', true, memoryData, mockSetKantorInMemory));

            act(() => result.current.setSelectedItems(memoryData));
            act(() => result.current.handleDeleteBulkRows());

            expect(mockSetKantorInMemory).toHaveBeenCalled();
            const updaterFn = mockSetKantorInMemory.mock.calls[0][0];
            const updatedState = updaterFn(memoryData);
            expect(updatedState.length).toBe(0);
        });
    });


    describe('General and UI Logic', () => {
        it('should handle starting a new entry', () => {
            const { result } = renderHook(() => useKantorTable('any-id', false, [], mockSetKantorInMemory));
            act(() => result.current.handleStartNew(true));

            expect(result.current.createNewData).toBe(true);
            expect(result.current.editMode).toBe(false);
            expect(mockReset).toHaveBeenCalledWith({ namaKantor: '', isPrimary: false, alamat: '', nomorTelepon: '' });
        });

        it('should handle starting an edit', () => {
            const { result } = renderHook(() => useKantorTable('any-id', false, [], mockSetKantorInMemory));
            const rowData = { id: 'k-123', namaKantor: 'Kantor Edit' };

            act(() => result.current.handleStartEditing(rowData));

            expect(result.current.editMode).toBe(true);
            expect(result.current.createNewData).toBe(false);
            expect(result.current.editingRow).toEqual(rowData);
            expect(mockReset).toHaveBeenCalledWith(rowData);
        });

        it('should handle canceling an edit', () => {
            const { result } = renderHook(() => useKantorTable('any-id', false, [], mockSetKantorInMemory));

            act(() => result.current.handleStartEditing({ id: 'k-123' }));
            act(() => result.current.handleCancelEditing());

            expect(result.current.editMode).toBe(false);
            expect(result.current.editingRow.id).toBeNull();
            expect(mockReset).toHaveBeenCalledWith({ namaKantor: '', isPrimary: false, alamat: '', nomorTelepon: '' });
        });

        it('should call showRevoConfirmDialog for single delete', () => {
            const { result } = renderHook(() => useKantorTable('any-id', false, [], mockSetKantorInMemory));
            const item = { id: 'k-1', namaKantor: 'Kantor Tes' };

            act(() => result.current.handleDeleteOneRow(item));

            expect(mockShowRevoConfirmDialog).toHaveBeenCalledWith(
                'Konfirmasi Hapus',
                'Apakah Anda yakin ingin menghapus: Kantor Tes?',
                expect.any(Function)
            );
        });

        it('should call showRevoConfirmDialog for bulk delete', () => {
            const { result } = renderHook(() => useKantorTable('any-id', false, [], mockSetKantorInMemory));
            const items = [{ id: 'k-1', namaKantor: 'Satu' }, { id: 'k-2', namaKantor: 'Dua' }];

            act(() => result.current.setSelectedItems(items));
            act(() => result.current.handleDeleteBulkRows());

            expect(mockShowRevoConfirmDialog).toHaveBeenCalledWith(
                'Konfirmasi Hapus',
                expect.stringContaining('Apakah Anda yakin ingin menghapus Satu, dan Dua?'),
                expect.any(Function)
            );
        });

        it('should dispatch setLazyState on onPageLazy', () => {
            const { result } = renderHook(() => useKantorTable('any-id', false, [], mockSetKantorInMemory));
            const event = { first: 20, rows: 20, page: 2 };

            act(() => result.current.onPageLazy(event));

            expect(mockDispatch).toHaveBeenCalledWith(setLazyState({ ...result.current.lazyState, first: 20, rows: 20, page: 2 }));
        });

        it('should dispatch setLazyState on onSortLazy', () => {
            const { result } = renderHook(() => useKantorTable('any-id', false, [], mockSetKantorInMemory));
            const event1 = { sortField: 'namaKantor', sortOrder: -1 };

            act(() => result.current.onSortLazy(event1));

            expect(mockDispatch).toHaveBeenCalledWith(setLazyState({ ...result.current.lazyState, sortField: 'namaKantor', sortOrder: 'desc' }));

            const event2 = { sortField: 'namaKantor', sortOrder: 1 };

            act(() => result.current.onSortLazy(event2));

            expect(mockDispatch).toHaveBeenCalledWith(setLazyState({ ...result.current.lazyState, sortField: 'namaKantor', sortOrder: 'asc' }));
        });

        it('should dispatch setLazyState on onFilterLazy', () => {
            const { result } = renderHook(() => useKantorTable('any-id', false, [], mockSetKantorInMemory));
            const event = { filters: { global: { value: 'test' } } };

            act(() => result.current.onFilterLazy(event));

            expect(mockDispatch).toHaveBeenCalledWith(setLazyState({ ...result.current.lazyState, first: 0, page: 1, filters: event.filters }));
        });
    });
});