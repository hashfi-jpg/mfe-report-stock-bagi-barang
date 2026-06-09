import { createSlice } from '@reduxjs/toolkit';
import {
    getData,
    deleteSelectedData,
    addData,
    updateData,
    getAllData,
    uploadDataBE
} from './color.thunks';
import { FilterMatchMode } from 'primereact/api';

const initialState = {
    items: [],
    colors: [],
    loading: false,
    error: null,
    selectedColor: null,
    totalRecords: 0,
    allColors: [],
    lazyState: {
        first: 0,
        rows: 25,
        page: 1,
        sortField: null,
        sortOrder: null,
        filters: {
            vcode: { value: [], matchMode: FilterMatchMode.IN },
            vdescription: { value: '', matchMode: FilterMatchMode.CONTAINS },
            dcreatedatetime: { value: [], matchMode: FilterMatchMode.BETWEEN },
            vcreateby: { value: '', matchMode: FilterMatchMode.CONTAINS },
            dmodifieddatetime: { value: [], matchMode: FilterMatchMode.BETWEEN },
            vmodifiedby: { value: '', matchMode: FilterMatchMode.CONTAINS }
        }
    }
};

const colorSlice = createSlice({
    name: 'color',
    initialState,
    reducers: {
        setColors: (state, action) => {
            state.colors = action.payload;
        },
        setLazyState: (state, action) => {
            state.lazyState = action.payload;
        },
        setSelectedColor: (state, action) => {
            state.selectedColor = action.payload;
        },
        resetLazyState: (state) => {
            state.lazyState = initialState.lazyState;
        }
    },
    extraReducers: (builder) => {
        builder
            // Fetch Colors
            .addCase(getData.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getData.fulfilled, (state, action) => {
                state.loading = false;
                state.colors = action.payload.result;
                state.items = action.payload.result;
                state.totalRecords = action.payload.totalRecords;
            })
            .addCase(getData.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            })
            // Delete Color
            .addCase(deleteSelectedData.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(deleteSelectedData.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(deleteSelectedData.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            })
            // Add Color
            .addCase(addData.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(addData.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(addData.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            })
            // Update Color
            .addCase(updateData.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(updateData.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(updateData.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            })
            // Upload Color BE
            .addCase(uploadDataBE.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(uploadDataBE.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(uploadDataBE.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Get All Data
            .addCase(getAllData.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getAllData.fulfilled, (state, action) => {
                state.loading = false;
                state.allColors = action.payload;
            })
            .addCase(getAllData.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            });
    }
});

export const { setColors, setLazyState, setSelectedColor, resetLazyState } = colorSlice.actions;
export default colorSlice.reducer;