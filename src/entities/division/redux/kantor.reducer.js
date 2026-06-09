import { createSlice } from '@reduxjs/toolkit';
import { createDataKantor, deleteDataKantor, getDataKantor, updateDataKantor } from './kantor.thunks';

const initialState = {
    items: [],
    kantors: [],
    loading: false,
    error: null,
    totalRecords: 0,
    lazyState: {
        first: 0,
        rows: 25,
        page: 1,
        sortField: null,
        sortOrder: null,
        filters: {
            namaKantor: { value: '', matchMode: 'contains' },
            alamat: { value: '', matchMode: 'contains' },
            nomorTelepon: { value: '', matchMode: 'contains' },
            isPrimary: { value: '', matchMode: 'equals' }
        }
    }
};

const kantorSlice = createSlice({
    name: 'kantor',
    initialState,
    reducers: {
        setLazyState: (state, action) => {
            state.lazyState = action.payload;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getDataKantor.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getDataKantor.fulfilled, (state, action) => {
                state.loading = false;
                state.kantors = action.payload.result;
                state.totalRecords = action.payload.totalRecords;
            })
            .addCase(getDataKantor.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            })

            .addCase(createDataKantor.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(createDataKantor.fulfilled, (state, action) => {
                state.loading = false;
                state.error = null;
            })
            .addCase(createDataKantor.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            })

            .addCase(updateDataKantor.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(updateDataKantor.fulfilled, (state, action) => {
                state.loading = false;
                state.error = null;
            })
            .addCase(updateDataKantor.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            })

            .addCase(deleteDataKantor.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(deleteDataKantor.fulfilled, (state, action) => {
                state.loading = false;
                state.error = null;
            })
            .addCase(deleteDataKantor.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            });
    }
});

export const { setLazyState } = kantorSlice.actions;
export default kantorSlice.reducer;