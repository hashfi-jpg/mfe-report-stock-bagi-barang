import { createSlice } from '@reduxjs/toolkit';
import { getData, addData, updateData, deleteData } from './ReportStockBagiBarang.thunks';

const initialState = {
    items: [], loading: false, error: null, totalRecords: 0,
    lazyState: {
        first: 0, rows: 10, page: 1,
        sortField: null, sortOrder: null,
        filters: {
            'tes': { value: '', matchMode: 'contains' }
        }
    }
};

const ReportStockBagiBarangSlice = createSlice({
    name: 'ReportStockBagiBarang',
    initialState,
    reducers: {
        setLazyState: (state, action) => { state.lazyState = action.payload; },
        resetLazyState: (state) => { state.lazyState = initialState.lazyState; }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getData.pending, (state) => { state.loading = true; })
            .addCase(getData.fulfilled, (state, action) => {
                state.loading = false;
                state.items = action.payload.result;
                state.totalRecords = action.payload.totalRecords;
            })
            .addMatcher(
                (action) => [getData.rejected, addData.rejected, updateData.rejected, deleteData.rejected].includes(action.type),
                (state, action) => { state.loading = false; state.error = action.payload; }
            );
    }
});
export const { setLazyState, resetLazyState } = ReportStockBagiBarangSlice.actions;
export default ReportStockBagiBarangSlice.reducer;
