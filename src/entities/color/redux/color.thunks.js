import { createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '../../../api/axiosInstance';
import { RevoTimezone } from '../../../shared/services/RevoTimezone';

/**
 * Helper untuk mengubah string waktu dari UI menjadi string UTC format "YYYY-MM-DD HH:mm:ss"
 * dengan memanfaatkan RevoTimezone utility.
 * @param {string} dateStr - String tanggal dari UI
 * @param {boolean} isEndDate - Apakah ini adalah nilai batas akhir pencarian (End Date)?
 */
const convertToUTC = (dateStr, isEndDate = false) => {
    if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
        let finalDateStr = dateStr;

        // Jika string hanya tanggal (panjang 10 karakter)
        if (dateStr.length === 10) {
            // Start Date dipaksa ke 00:00:00, End Date dipaksa ke 23:59:59 (Waktu GMT/Sesi Saat Ini)
            finalDateStr = isEndDate ? `${dateStr} 23:59:59` : `${dateStr} 00:00:00`;
        }

        // Konversi ke UTC menggunakan utility bawaan (format 'string' akan me-return YYYY-MM-DD HH:mm:ss)
        return RevoTimezone.gmtToUtc(finalDateStr, 'string');
    }
    return dateStr;
};

/**
 * Membangun query string dari object parameter.
 * @param {Object} params - Object berisi konfigurasi filter, sort, dan pagination.
 * @returns {string} - String query params (format URL encoded).
 */
export const revoQueryParams = (params) => {
    try {
        if (!params) return '';

        const queryParams = new URLSearchParams();

        // 1. Standard Pagination
        if (params.first !== undefined && params.first !== null) {
            queryParams.append('first', params.first.toString());
        }
        if (params.rows !== undefined && params.rows !== null) {
            queryParams.append('rows', params.rows.toString());
        }
        if (params.page !== undefined && params.page !== null) {
            queryParams.append('page', params.page.toString());
        }

        // 2. Standard Sorting
        if (params.sortField) {
            queryParams.append('sortField', params.sortField);
            if (params.sortOrder !== undefined && params.sortOrder !== null) {
                queryParams.append('sortOrder', params.sortOrder.toString());
            }
        }

        // 3. Filtering dengan Handling Khusus
        if (params.filters && typeof params.filters === 'object') {
            Object.entries(params.filters).forEach(([key, filter]) => {
                if (!filter || typeof filter !== 'object') return;

                const { value, matchMode } = filter;

                if (value !== null && value !== undefined && value !== '') {

                    // --- KHUSUS ARRAY (Chips / MultiSelect / DateRange) ---
                    if (Array.isArray(value)) {
                        if (value.length > 0) {
                            // Mode Between / Date Range
                            if (matchMode === 'dateRange' || matchMode === 'between') {
                                const joinedValue = value.map((v, index) => {
                                    const isEndDate = index === 1; // Index 1 adalah batas akhir (End Date)
                                    return v ? convertToUTC(v, isEndDate) : '';
                                }).join(',');

                                queryParams.append(`filters.${key}.value`, joinedValue);
                                queryParams.append(`filters.${key}.matchMode`, matchMode);
                            }
                            // Mode Array lainnya (IN / NOT IN)
                            else {
                                // Berjaga-jaga jika ada multi-select berwujud tanggal
                                const joinedValue = value.map(v => {
                                    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) {
                                        return convertToUTC(v);
                                    }
                                    return v;
                                }).join('|');

                                queryParams.append(`filters.${key}.value`, joinedValue);
                                queryParams.append(`filters.${key}.matchMode`, matchMode);
                            }
                        }
                    }
                    // --- TIPE DATA SINGLE (String / Number / Boolean / Tanggal) ---
                    else {
                        let finalValue = value.toString();

                        // Deteksi mode yang biasa digunakan untuk tanggal
                        const dateMatchModes = ['dateIs', 'dateIsNot', 'dateAfter', 'dateBefore'];

                        // Jika matchMode berhubungan dengan tanggal ATAU format teks berwujud tanggal (YYYY-MM-DD)
                        if (dateMatchModes.includes(matchMode) || /^\d{4}-\d{2}-\d{2}/.test(finalValue)) {
                            // Untuk dateBefore, kita paksa jam ke 23:59:59 (lokal) agar pencarian mencakup akhir hari tersebut
                            const isEndDate = matchMode === 'dateBefore';
                            finalValue = convertToUTC(finalValue, isEndDate);
                        }

                        queryParams.append(`filters.${key}.value`, finalValue);
                        queryParams.append(`filters.${key}.matchMode`, matchMode);
                    }
                }
            });
        }

        return queryParams.toString();

    } catch (error) {
        console.error('[QueryParamsBuilder] Gagal membangun query params:', error);
        return '';
    }
};

export const getData = createAsyncThunk('color/fetchColors', async (params, { rejectWithValue }) => {
    try {
        const queryParams = revoQueryParams(params);

        const response = await axiosInstance.get(`msf_master_product/Color?${queryParams.toString()}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching colors:', error);
        return rejectWithValue(error.response?.data || 'Failed to fetch data');
    }
});

export const deleteSelectedData = createAsyncThunk('color/deleteColor', async (data, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.delete('msf_master_product/Color', { data });
        return response.data;
    } catch (error) {
        console.error('Error deleting colors:', error);
        return rejectWithValue(error.response?.data);
    }
});

export const addData = createAsyncThunk('color/addColor', async (data, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.post('msf_master_product/Color', data);
        return response.data;
    } catch (error) {
        console.error('Error adding color:', error);
        return rejectWithValue(error.response?.data);
    }
});

export const updateData = createAsyncThunk('color/updateColor', async ({ id, data }, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.put(`msf_master_product/Color/${id}`, data);
        return response.data;
    } catch (error) {
        console.error('Error updating color:', error);
        return rejectWithValue(error.response);
    }
});

export const getAllData = createAsyncThunk('color/getAllData', async (_, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.get('msf_master_product/Color/GetAll');
        return response.data;
    } catch (error) {
        console.error('Error fetching all colors:', error);
        return rejectWithValue(error.response?.data || 'Failed to fetch all data');
    }
});

export const uploadDataBE = createAsyncThunk('color/uploadDataBE', async (data, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.post('msf_master_product/Color/Upload', data);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response);
    }
});