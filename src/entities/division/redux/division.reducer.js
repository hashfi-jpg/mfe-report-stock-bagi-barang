import { createSlice } from '@reduxjs/toolkit';
import { createData, deleteData, getById, getData, getDataAll, updateData } from './division.thunks';

const initialState = {
    items: [],
    selectedItem: null,
    loading: false,
    error: null,
    totalRecords: 0,
    lazyState: {
        first: 0,
        rows: 10,
        page: 1,
        sortField: null,
        sortOrder: null,
        filters: {
            kode: { value: [], matchMode: 'in' },
            nama: { value: '', matchMode: 'contains' },
            createdAt: { value: '', matchMode: 'between' },
        }
    }
};

// Daftar semua thunks dari slice ini
const divisionThunks = [getData, getById, createData, updateData, deleteData];

const divisionSlice = createSlice({
    name: 'division',
    initialState,
    reducers: {
        setLazyState: (state, action) => {
            state.lazyState = action.payload;
        },
        resetLazyState: (state) => {
            state.lazyState = initialState.lazyState;
        }
    },
    extraReducers: (builder) => {
        builder
            // Kasus spesifik untuk fulfilled
            .addCase(getDataAll.fulfilled, (state, action) => {
                state.items = action.payload.result;
            })
            .addCase(getData.fulfilled, (state, action) => {
                state.items = action.payload.result;
                state.totalRecords = action.payload.totalRecords;
            })
            .addCase(getById.fulfilled, (state, action) => {
                state.selectedItem = action.payload;
            })
            .addCase(deleteData.fulfilled, (state, action) => {
                state.items = state.items.filter((item) => !action.payload.ids.includes(item.id));
            })
            // Matcher untuk menangani semua state pending, fulfilled, dan rejected
            .addMatcher(
                (action) => divisionThunks.some(thunk => thunk.pending.type === action.type),
                (state) => {
                    state.loading = true;
                    state.error = null; // Reset error saat ada request baru
                }
            )
            .addMatcher(
                (action) => divisionThunks.some(thunk => thunk.fulfilled.type === action.type),
                (state) => {
                    state.loading = false;
                    state.error = null;
                }
            )
            .addMatcher(
                (action) => divisionThunks.some(thunk => thunk.rejected.type === action.type),
                (state, action) => {
                    state.loading = false;
                    state.error = action.payload;
                }
            );
    }
});
export const { setLazyState, resetLazyState } = divisionSlice.actions;
export default divisionSlice.reducer;