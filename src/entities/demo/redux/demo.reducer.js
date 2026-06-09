import { createSlice } from '@reduxjs/toolkit';
import { getConfigApp } from './demo.thunks';

const initialState = {
    data: [],
    error: null,
    loading: false
};

const demoSlice = createSlice({
    name: 'demo',
    initialState,
    reducers: {
        setData: (state, action) => {
            state.data = action.payload;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getConfigApp.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getConfigApp.fulfilled, (state, action) => {
                state.loading = false;
                state.data = action.payload;
            })
            .addCase(getConfigApp.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload?.data?.title || 'Gagal memuat data';
            });
    }
});

export const { setData } = demoSlice.actions;

export default demoSlice.reducer;
