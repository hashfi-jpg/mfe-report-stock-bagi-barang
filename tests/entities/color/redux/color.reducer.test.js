import colorReducer, { setLazyState, resetLazyState, setSelectedColor, setColors } from '../../../../src/entities/color/redux/color.reducer';
import {
    getData,
    getAllData,
    deleteSelectedData,
    addData,
    updateData,
    uploadDataBE
} from '../../../../src/entities/color/redux/color.thunks';

const initialState = colorReducer(undefined, {});

describe('Color Reducer', () => {

    // --- Pengujian Reducer Sinkron ---
    describe('Standard Reducers', () => {
        it('should return the initial state', () => {
            expect(initialState).toBeDefined();
            expect(initialState.loading).toBe(false);
            expect(initialState.colors).toEqual([]);
        });

        it('should handle setLazyState', () => {
            const newLazyState = { first: 10, rows: 50, page: 2 };
            const newState = colorReducer(initialState, setLazyState(newLazyState));
            expect(newState.lazyState).toEqual(newLazyState);
        });

        it('should handle resetLazyState', () => {
            const modifiedState = { ...initialState, lazyState: { first: 50, rows: 100 } };
            const newState = colorReducer(modifiedState, resetLazyState());
            expect(newState.lazyState).toEqual(initialState.lazyState);
        });

        it('should handle setSelectedColor', () => {
            const selectedData = { id: 1, vcode: 'RED' };
            const newState = colorReducer(initialState, setSelectedColor(selectedData));
            expect(newState.selectedColor).toEqual(selectedData);
        });

        it('should handle setColors', () => {
            const newColors = [{ id: 1, vcode: 'BLUE' }];
            const newState = colorReducer(initialState, setColors(newColors));
            expect(newState.colors).toEqual(newColors);
        });
    });

    // --- Pengujian Extra Reducers untuk Thunks ---
    const thunksToTest = [
        { name: 'getData', thunk: getData },
        { name: 'getAllData', thunk: getAllData },
        { name: 'deleteSelectedData', thunk: deleteSelectedData },
        { name: 'addData', thunk: addData },
        { name: 'updateData', thunk: updateData },
        { name: 'uploadDataBE', thunk: uploadDataBE },
    ];

    thunksToTest.forEach(({ name, thunk }) => {
        describe(`${name} extraReducers`, () => {
            it(`should handle ${name}.pending`, () => {
                const newState = colorReducer(initialState, thunk.pending());
                expect(newState.loading).toBe(true);
                expect(newState.error).toBeNull();
            });

            it(`should handle ${name}.fulfilled`, () => {
                const payload = { result: [{ id: 1 }], totalRecords: 1 };
                const newState = colorReducer({ ...initialState, loading: true }, thunk.fulfilled(payload));

                expect(newState.loading).toBe(false);

                // Logika spesifik berdasarkan thunk
                if (name === 'getData') {
                    expect(newState.colors).toEqual(payload.result);
                    expect(newState.totalRecords).toBe(payload.totalRecords);
                } else if (name === 'getAllData') {
                    expect(newState.allColors).toEqual(payload);
                }
            });

            it(`should handle ${name}.rejected`, () => {
                const error = { message: 'API Error' };
                const action = { type: thunk.rejected.type, error, payload: 'Generic Error' };
                const newState = colorReducer({ ...initialState, loading: true }, action);

                expect(newState.loading).toBe(false);

                // Logika error spesifik untuk uploadDataBE
                if (name === 'uploadDataBE') {
                    const errorPayload = { data: 'Invalid file' };
                    const actionWithPayload = { type: uploadDataBE.rejected.type, payload: errorPayload };
                    const stateWithPayload = colorReducer(initialState, actionWithPayload);
                    expect(stateWithPayload.error).toEqual(errorPayload);
                } else {
                    expect(newState.error).toBe('API Error');
                }
            });
        });
    });
});
