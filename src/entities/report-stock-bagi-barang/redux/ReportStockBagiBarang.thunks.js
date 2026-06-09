import { createAsyncThunk } from '@reduxjs/toolkit';
import { ReportStockBagiBarangApi } from '../api/dummyApi';
import AxiosInstance from '../../../api/axiosInstance'

export const getData = createAsyncThunk('ReportStockBagiBarang/getData', async ({format,data}, { rejectWithValue }) => {
    try { 
        const response = await AxiosInstance.post(`msf_birt/Report/GetReport/ReportStockBagiBarang?format=${format}`,data);
        return response.data; 
    } catch (e) { return rejectWithValue(e.message); }
});
export const addData = createAsyncThunk('ReportStockBagiBarang/create', async (data, { rejectWithValue }) => {
    try { return await ReportStockBagiBarangApi.create(data); } catch (e) { return rejectWithValue(e.message); }
});
export const updateData = createAsyncThunk('ReportStockBagiBarang/update', async ({ id, data }, { rejectWithValue }) => {
    try { return await ReportStockBagiBarangApi.update(id, data); } catch (e) { return rejectWithValue(e.message); }
});
export const deleteData = createAsyncThunk('ReportStockBagiBarang/delete', async (ids, { rejectWithValue }) => {
    try { return await ReportStockBagiBarangApi.delete(ids); } catch (e) { return rejectWithValue(e.message); }
});
