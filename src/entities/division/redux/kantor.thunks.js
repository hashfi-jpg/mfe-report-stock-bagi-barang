import { createAsyncThunk } from '@reduxjs/toolkit';
import { kantorApi } from '../api/masterApi'; // Pastikan path ini benar

export const getDataKantorByDivisionId = createAsyncThunk('kantor/getDataByDivisionId', async (divisionId, { rejectWithValue }) => {
    try {
        return await kantorApi.getByDivisi(divisionId);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});

export const getDataKantor = createAsyncThunk('kantor/getData', async ({ params, divisionId }, { rejectWithValue }) => {
    try {
        return await kantorApi.getAll(params, divisionId);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});

export const createDataKantor = createAsyncThunk('kantor/create', async ({data}, { rejectWithValue }) => {
    try {
        console.warn("SEDANG MELAKUKAN CREATE: ", data);
        return await kantorApi.create(data);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});

export const updateDataKantor = createAsyncThunk('kantor/update', async ({ id, data }, { rejectWithValue }) => {
    try {
        console.warn("SEDANG MELAKUKAN UPDATE: ", id, data);
        return await kantorApi.update(id, data);
    } catch (e) {
        console.error("ERROR UPDATE: ", e);
        return rejectWithValue(e.message);
    }
});

export const deleteDataKantor = createAsyncThunk('kantor/delete', async ({ids}, { rejectWithValue }) => {
    try {
        return await kantorApi.delete(ids);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});