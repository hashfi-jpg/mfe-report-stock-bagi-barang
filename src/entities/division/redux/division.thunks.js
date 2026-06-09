import { createAsyncThunk } from '@reduxjs/toolkit';
import { divisionApi } from '../api/masterApi';

export const getDataAll = createAsyncThunk('division/getAllMain', async (_, { rejectWithValue }) => {
    try {
        return await divisionApi.getAllDivision();
    } catch (e) {
        return rejectWithValue(e.message);
    }
});

export const getData = createAsyncThunk('division/getAll', async (params, { rejectWithValue }) => {
    try {
        const queryParams = new URLSearchParams();

        // Standard Pagination
        queryParams.append('first', params.first);
        queryParams.append('rows', params.rows);
        queryParams.append('page', params.page);

        // Standard Sorting
        if (params.sortField) {
            queryParams.append('sortField', params.sortField);
            queryParams.append('sortOrder', params.sortOrder);
        }

        // 3Filtering dengan Separator Pipe (|)
        if (params.filters) {
            Object.entries(params.filters).forEach(([key, filter]) => {
                // Pastikan value valid (tidak null/undefined dan bukan string kosong)
                if (filter.value !== null && filter.value !== undefined && filter.value !== '') {
                    // KHUSUS ARRAY (Chips / One-Of) ---
                    if (Array.isArray(filter.value)) {
                        if (filter.value.length > 0) {
                            // Cek MatchMode
                            // Jika matchMode adalah range, gabung dengan koma (atau kirim array asli jika library request mendukung)
                            if (filter.matchMode === 'dateRange' || filter.matchMode === 'between') {
                                // Hasil: "2023-01-01 10:00,2023-01-02 14:00"
                                const joinedValue = filter.value.join(',');
                                queryParams.append(`filters.${key}.value`, joinedValue);
                                queryParams.append(`filters.${key}.matchMode`, filter.matchMode);
                            }
                            // Jika matchMode adalah 'in' / 'exclude' (Chips)
                            else {
                                // Hasil: "A15|A14|A67"
                                const joinedValue = filter.value.join('|');
                                queryParams.append(`filters.${key}.value`, joinedValue);
                                queryParams.append(`filters.${key}.matchMode`, filter.matchMode);
                            }
                        }
                    }
                    // --- TIPE DATA LAIN (String/Number/Boolean) ---
                    else {
                        queryParams.append(`filters.${key}.value`, filter.value);
                        queryParams.append(`filters.${key}.matchMode`, filter.matchMode);
                    }
                }
            });
        }

        console.log(`...?${queryParams.toString()}`);

        // 5. Execute Request
        // Jika menggunakan Real API dengan Axios:
        // const response = await axiosInstance.get(`division?${queryParams.toString()}`);
        // return response.data;

        // Jika menggunakan Dummy API (masterApi.js):
        // Note: Dummy API kita sebelumnya menerima object params, bukan query string.
        // Jika Anda ingin test query string, Anda harus memparsingnya di sisi API dummy.
        // Untuk sekarang saya kembalikan ke format object params agar tidak error di dummy:
        return await divisionApi.getAll(params);
    } catch (error) {
        console.error('Error fetching data:', error);
        return rejectWithValue(error.response?.data?.message || error.message || 'Failed to fetch data');
    }
});

export const getById = createAsyncThunk('division/getById', async (id, { rejectWithValue }) => {
    try {
        return await divisionApi.getById(id);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});
export const createData = createAsyncThunk('division/create', async (data, { rejectWithValue }) => {
    try {
        return await divisionApi.create(data);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});
export const updateData = createAsyncThunk('division/update', async ({ id, data }, { rejectWithValue }) => {
    try {
        return await divisionApi.update(id, data);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});
export const deleteData = createAsyncThunk('division/delete', async (ids, { rejectWithValue }) => {
    try {
        return await divisionApi.delete(ids);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});
