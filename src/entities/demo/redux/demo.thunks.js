import { createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '../../../api/axiosInstance';


export const getConfigApp = createAsyncThunk('demo/getConfigApp', async (id, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.get(`msf_iam/App/byid/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching config app:', error?.response?.status);
        return rejectWithValue({
            status: error.response?.status,
            data: error.response?.data || { message: error.message }
        });
    }
});