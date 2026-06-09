import axios from '../../../../src/api/axiosInstance';
import {
    getData,
    addData,
    deleteSelectedData,
    updateData,
    getAllData,
    uploadDataBE,
} from '../../../../src/entities/color/redux/color.thunks';

// Mock axios untuk mengontrol respons API
jest.mock('../../../../src/api/axiosInstance');

describe('Color Thunks', () => {
    let dispatch;
    let getState;
    let rejectWithValue;

    beforeEach(() => {
        dispatch = jest.fn();
        getState = jest.fn();
        rejectWithValue = jest.fn((payload) => payload); // Mock rejectWithValue agar mengembalikan payload
        jest.clearAllMocks();
    });

    // ================== getData Thunk ==================
    describe('getData', () => {
        it('should build URL with all optional params (sort, filter, companyId)', async () => {
            axios.get.mockResolvedValue({ data: {} });
            Storage.prototype.getItem = jest.fn(() => 'test-company-id');

            const params = {
                first: 0, rows: 10, page: 1,
                sortField: 'vcode', sortOrder: 'asc',
                filters: { vcode: { value: 'test', matchMode: 'contains' } },
            };

            const thunk = getData(params);
            await thunk(dispatch, getState, { rejectWithValue });

            const calledUrl = axios.get.mock.calls[0][0];
            expect(calledUrl).toContain('sortField=vcode');
            expect(calledUrl).toContain('filters.vcode.value=test');
            expect(calledUrl).toContain('companyId=test-company-id');
        });

        it('should build URL without optional params', async () => {
            axios.get.mockResolvedValue({ data: {} });
            // localStorage.getItem akan mengembalikan undefined/null
            Storage.prototype.getItem = jest.fn(() => null); // atau undefined

            const params = { first: 0, rows: 10, page: 1 }; // Tanpa sort, filter, companyId

            const thunk = getData(params);
            await thunk(dispatch, getState, { rejectWithValue });

            const calledUrl = axios.get.mock.calls[0][0];
            expect(calledUrl).not.toContain('sortField');
            expect(calledUrl).not.toContain('filters');
            expect(calledUrl).not.toContain('companyId');
        });

        it('should ignore filters with empty or null values', async () => {
            axios.get.mockResolvedValue({ data: {} });
            const params = {
                first: 0, rows: 10, page: 1,
                filters: {
                    vcode: { value: '', matchMode: 'contains' },
                    vdescription: { value: null, matchMode: 'equals' }
                },
            };

            const thunk = getData(params);
            await thunk(dispatch, getState, { rejectWithValue });

            const calledUrl = axios.get.mock.calls[0][0];
            expect(calledUrl).not.toContain('filters');
        });

        it('should handle API error with response.data', async () => {
            const errorResponse = { data: 'Fetch failed' };
            axios.get.mockRejectedValue({ response: errorResponse });

            const thunk = getData({ first: 0, rows: 10, page: 1 });
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toEqual(errorResponse.data);
        });

        it('should handle network error without response.data', async () => {
            axios.get.mockRejectedValue(new Error('Network Error'));
            const thunk = getData({ first: 0, rows: 10, page: 1 });
            const result = await thunk(dispatch, getState, { rejectWithValue });
            expect(result.payload).toEqual('Failed to fetch data');
        });
    });

    // ================== getAllData Thunk ==================
    describe('getAllData', () => {
        it('should handle successful getAllData fetching', async () => {
            const mockData = { result: [{ id: 1 }, { id: 2 }] };
            axios.get.mockResolvedValue({ data: mockData });

            const thunk = getAllData();
            await thunk(dispatch, getState, { rejectWithValue });

            expect(axios.get).toHaveBeenCalledWith('msf_master_product/Color/GetAll');
        });

        it('should handle failed getAllData fetching', async () => {
            const error = new Error('Fetch All Error');
            axios.get.mockRejectedValue(error);

            const thunk = getAllData();
            const result = await thunk(dispatch, getState, undefined);

            expect(result.meta.requestStatus).toBe('rejected');
            expect(result.error.message).toBe('Rejected');
        });
    });

    // ================== addData Thunk ==================
    describe('addData', () => {
        it('should handle successful data creation', async () => {
            const newData = { vcode: 'BLUE', vdescription: 'Warna Biru' };
            axios.post.mockResolvedValue({ data: newData });

            const thunk = addData(newData);
            await thunk(dispatch, getState, { rejectWithValue });

            expect(axios.post).toHaveBeenCalledWith('msf_master_product/Color', newData);
        });

        it('should handle failed data creation', async () => {
            const errorResponse = { data: 'Create failed' };
            axios.post.mockRejectedValue({ response: errorResponse });

            const thunk = addData({});
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toEqual('Create failed');
        });
    });

    // ================== deleteSelectedData Thunk ==================
    describe('deleteSelectedData', () => {
        it('should handle successful data deletion', async () => {
            const dataToDelete = { id: '1', rowVersion: 'v1' };
            axios.delete.mockResolvedValue({ data: { success: true } });

            const thunk = deleteSelectedData(dataToDelete);
            await thunk(dispatch, getState, { rejectWithValue });

            expect(axios.delete).toHaveBeenCalledWith('msf_master_product/Color', { data: dataToDelete });
        });

        it('should handle failed data deletion', async () => {
            const errorResponse = { data: 'Delete failed' };
            axios.delete.mockRejectedValue({ response: errorResponse });

            const thunk = deleteSelectedData({ '1': 'v1' });
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toEqual(errorResponse.data);
        });
    });

    // ================== updateData Thunk ==================
    describe('updateData', () => {
        it('should handle successful data update', async () => {
            const updatePayload = { id: '1', data: { vcode: 'GREEN' } };
            axios.put.mockResolvedValue({ data: updatePayload.data });

            const thunk = updateData(updatePayload);
            await thunk(dispatch, getState, { rejectWithValue });

            expect(axios.put).toHaveBeenCalledWith(
                `msf_master_product/Color/${updatePayload.id}`,
                updatePayload.data,
            );
        });

        it('should handle failed data update', async () => {
            const errorResponse = { data: 'Update failed' };
            axios.put.mockRejectedValue({ response: errorResponse });

            const thunk = updateData({ id: '1', data: {} });
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toEqual(errorResponse);
        });
    });

    // ================== uploadDataBE Thunk ==================
    describe('uploadDataBE', () => {
        it('should handle successful upload', async () => {
            const uploadPayload = { fileName: 'test.xlsx' };
            axios.post.mockResolvedValue({ data: { success: true } });

            const thunk = uploadDataBE(uploadPayload);
            await thunk(dispatch, getState, { rejectWithValue });

            expect(axios.post).toHaveBeenCalledWith('msf_master_product/Color/Upload', uploadPayload);
        });

        it('should handle failed upload', async () => {
            const errorResponse = { data: 'Upload failed' };
            axios.post.mockRejectedValue({ response: errorResponse });

            const thunk = uploadDataBE({});
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toEqual(errorResponse);
        });
    });
});
