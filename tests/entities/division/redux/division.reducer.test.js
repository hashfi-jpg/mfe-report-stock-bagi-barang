import divisionReducer, { setLazyState, resetLazyState } from '../../../../src/entities/division/redux/division.reducer';
import { createData, deleteData, getById, getData, updateData } from '../../../../src/entities/division/redux/division.thunks';

// Dapatkan initial state dengan memanggil reducer tanpa state dan action
const initialState = divisionReducer(undefined, {});

describe('Division Reducer', () => {
    // --- Pengujian Reducer Sinkron ---
    describe('Standard Reducers', () => {
        it('should return the initial state', () => {
            // Memastikan state awal sesuai dengan yang diharapkan
            expect(initialState).toBeDefined();
            expect(initialState.loading).toBe(false);
            expect(initialState.items).toEqual([]);
            expect(initialState.totalRecords).toBe(0);
            expect(initialState.error).toBeNull();
        });

        it('should handle setLazyState', () => {
            // Menguji action setLazyState
            const newLazyState = { first: 20, rows: 50, page: 2, sortField: 'nama', sortOrder: 'asc' };
            const newState = divisionReducer(initialState, setLazyState(newLazyState));
            expect(newState.lazyState).toEqual(newLazyState);
        });

        it('should handle resetLazyState', () => {
            // Menguji action resetLazyState
            const modifiedState = { ...initialState, lazyState: { first: 100, rows: 200 } };
            const newState = divisionReducer(modifiedState, resetLazyState());
            expect(newState.lazyState).toEqual(initialState.lazyState);
        });
    });

    // --- Pengujian Extra Reducers untuk Thunks ---
    describe('getData extraReducers', () => {
        it('should handle getData.pending', () => {
            const newState = divisionReducer(initialState, getData.pending());
            expect(newState.loading).toBe(true);
        });

        it('should handle getData.fulfilled', () => {
            const payload = { result: [{ id: 1, nama: 'IT' }], totalRecords: 1 };
            const stateBefore = { ...initialState, loading: true };
            const newState = divisionReducer(stateBefore, getData.fulfilled(payload));

            expect(newState.loading).toBe(false);
            expect(newState.items).toEqual(payload.result);
            expect(newState.totalRecords).toBe(payload.totalRecords);
        });
    });

    describe('getById extraReducers', () => {
        it('should handle getById.fulfilled', () => {
            const payload = { id: 1, nama: 'Finance' };
            const newState = divisionReducer(initialState, getById.fulfilled(payload));
            expect(newState.selectedItem).toEqual(payload);
        });
    });

    describe('deleteData extraReducers', () => {
        it('should handle deleteData.fulfilled', () => {
            const stateWithItems = {
                ...initialState,
                items: [
                    { id: '1', name: 'Divisi A' },
                    { id: '2', name: 'Divisi B' },
                    { id: '3', name: 'Divisi C' }
                ]
            };
            const actionPayload = { ids: ['2'] }; // Payload dari thunk adalah objek dengan properti 'ids'
            const newState = divisionReducer(stateWithItems, deleteData.fulfilled(actionPayload));

            // Memastikan item dengan id '2' telah dihapus
            expect(newState.items.length).toBe(2);
            expect(newState.items.find((item) => item.id === '2')).toBeUndefined();
            expect(newState.items).toEqual([
                { id: '1', name: 'Divisi A' },
                { id: '3', name: 'Divisi C' }
            ]);
        });
    });

    // --- Pengujian addMatcher untuk semua action.rejected ---
    describe('addMatcher for rejected actions', () => {
        // Daftar semua thunk yang rejection-nya ditangani oleh addMatcher
        const thunksWithMatcher = [getData, getById, createData, updateData, deleteData];

        thunksWithMatcher.forEach((thunk) => {
            it(`should handle ${thunk.typePrefix}.rejected`, () => {
                const errorPayload = { message: 'Terjadi kesalahan pada server' };
                // Membuat action rejected secara manual untuk simulasi
                const rejectedAction = {
                    type: thunk.rejected.type,
                    payload: errorPayload
                };

                const stateBefore = { ...initialState, loading: true };
                const newState = divisionReducer(stateBefore, rejectedAction);

                expect(newState.loading).toBe(false);
                expect(newState.error).toEqual(errorPayload);
            });
        });
    });
});