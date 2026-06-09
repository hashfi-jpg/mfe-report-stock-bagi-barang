import kantorReducer, { setLazyState } from '../../../../src/entities/division/redux/kantor.reducer';
import {
    createDataKantor,
    deleteDataKantor,
    getDataKantor,
    updateDataKantor
} from '../../../../src/entities/division/redux/kantor.thunks';

// Dapatkan initial state dengan memanggil reducer tanpa state dan action
const initialState = kantorReducer(undefined, {});

describe('Kantor Reducer', () => {

    // --- Pengujian Reducer Sinkron ---
    describe('Standard Reducers', () => {
        it('should return the initial state', () => {
            expect(initialState).toBeDefined();
            expect(initialState.loading).toBe(false);
            expect(initialState.kantors).toEqual([]);
            expect(initialState.totalRecords).toBe(0);
            expect(initialState.error).toBeNull();
        });

        it('should handle setLazyState', () => {
            const newLazyState = { first: 10, rows: 50, page: 2 };
            const newState = kantorReducer(initialState, setLazyState(newLazyState));
            expect(newState.lazyState).toEqual(newLazyState);
        });
    });

    // --- Pengujian Extra Reducers untuk Thunks ---

    // Definisikan semua thunk yang akan diuji dalam sebuah array
    const thunksToTest = [
        { name: 'getDataKantor', thunk: getDataKantor },
        { name: 'createDataKantor', thunk: createDataKantor },
        { name: 'updateDataKantor', thunk: updateDataKantor },
        { name: 'deleteDataKantor', thunk: deleteDataKantor }
    ];

    // Lakukan iterasi untuk setiap thunk untuk menguji kasus pending, fulfilled, dan rejected
    thunksToTest.forEach(({ name, thunk }) => {
        describe(`${name} extraReducers`, () => {

            it('should handle .pending state', () => {
                const stateBefore = { ...initialState, error: 'Previous Error' };
                const newState = kantorReducer(stateBefore, thunk.pending());
                expect(newState.loading).toBe(true);
                expect(newState.error).toBeNull(); // Memastikan error sebelumnya di-reset
            });

            it('should handle .fulfilled state', () => {
                const stateBefore = { ...initialState, loading: true };
                // Buat payload dinamis, hanya relevan untuk getDataKantor
                const payload = { result: [{ id: 1, namaKantor: 'KC Jakarta' }], totalRecords: 1 };
                const newState = kantorReducer(stateBefore, thunk.fulfilled(payload));

                expect(newState.loading).toBe(false);
                expect(newState.error).toBeNull();

                // Logika spesifik hanya untuk getDataKantor.fulfilled
                if (name === 'getDataKantor') {
                    expect(newState.kantors).toEqual(payload.result);
                    expect(newState.totalRecords).toBe(payload.totalRecords);
                } else {
                    // Untuk thunk lain, pastikan state tidak berubah (selain loading & error)
                    expect(newState.kantors).toEqual(initialState.kantors);
                    expect(newState.totalRecords).toBe(initialState.totalRecords);
                }
            });

            it('should handle .rejected state', () => {
                const stateBefore = { ...initialState, loading: true };
                const error = { message: 'Terjadi kegagalan pada API' };
                // Action rejected dari createAsyncThunk memiliki properti 'error'
                const rejectedAction = { type: thunk.rejected.type, error: error };
                const newState = kantorReducer(stateBefore, rejectedAction);

                expect(newState.loading).toBe(false);
                expect(newState.error).toBe(error.message);
            });
        });
    });
});