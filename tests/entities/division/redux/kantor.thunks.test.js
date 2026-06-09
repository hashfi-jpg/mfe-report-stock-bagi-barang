import { kantorApi } from '../../../../src/entities/division/api/masterApi';
import {
    getDataKantor,
    createDataKantor,
    updateDataKantor,
    deleteDataKantor,
    getDataKantorByDivisionId
} from '../../../../src/entities/division/redux/kantor.thunks';

// Mock seluruh modul API untuk mengisolasi thunks
jest.mock('../../../../src/entities/division/api/masterApi');

describe('Kantor Thunks', () => {
    let dispatch;
    let getState;
    let rejectWithValue;

    beforeEach(() => {
        dispatch = jest.fn();
        getState = jest.fn();
        // Mock rejectWithValue agar mengembalikan payload-nya untuk kemudahan assertion
        rejectWithValue = jest.fn((payload) => ({ payload, meta: {}, error: {} }));
        jest.clearAllMocks();
    });

    // ================== getDataKantorByDivisionId ==================
    describe('getDataKantorByDivisionId thunk', () => {
        it('should dispatch fulfilled action when fetching by division ID is successful', async () => {
            const mockResponse = { data: [{ id: 'kan-1', namaKantor: 'Kantor Pusat IT' }], totalRecords: 1 };
            kantorApi.getByDivisi.mockResolvedValue(mockResponse);

            const thunk = getDataKantorByDivisionId('div-1');
            await thunk(dispatch, getState, { rejectWithValue });

            expect(kantorApi.getByDivisi).toHaveBeenCalledWith('div-1');
            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: getDataKantorByDivisionId.fulfilled.type, payload: mockResponse }));
        });

        it('should dispatch rejected action when fetching by division ID fails', async () => {
            const errorMessage = 'Error fetching by division ID';
            kantorApi.getByDivisi.mockRejectedValue(new Error(errorMessage));

            const thunk = getDataKantorByDivisionId('div-1');
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toBe(errorMessage); // Verifikasi baris 8
        });
    });

    // ================== getDataKantor ==================
    describe('getDataKantor thunk', () => {
        it('should dispatch fulfilled action when API call is successful', async () => {
            const mockResponse = { result: [{ id: 'kan-1', namaKantor: 'Kantor Cabang' }], totalRecords: 1 };
            kantorApi.getAll.mockResolvedValue(mockResponse);
            const payload = { params: {}, divisionId: 'div-1' };

            const thunk = getDataKantor(payload);
            await thunk(dispatch, getState, { rejectWithValue });

            expect(kantorApi.getAll).toHaveBeenCalledWith(payload.params, payload.divisionId);
            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: getDataKantor.fulfilled.type, payload: mockResponse }));
        });

        it('should dispatch rejected action when API call fails', async () => {
            const errorMessage = 'Failed to fetch kantor';
            kantorApi.getAll.mockRejectedValue(new Error(errorMessage));
            const payload = { params: {}, divisionId: 'div-1' };

            const thunk = getDataKantor(payload);
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toBe(errorMessage);
        });
    });

    // ================== createDataKantor ==================
    describe('createDataKantor thunk', () => {
        it('should dispatch fulfilled action on successful creation', async () => {
            const newData = { namaKantor: 'Kantor Baru', idDivisi: 'div-1' };
            const createdItem = { data: { id: 'kan-new', ...newData } };
            kantorApi.create.mockResolvedValue(createdItem);
            const payload = { data: newData };

            const thunk = createDataKantor(payload);
            await thunk(dispatch, getState, { rejectWithValue });

            expect(kantorApi.create).toHaveBeenCalledWith(newData);
            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: createDataKantor.fulfilled.type, payload: createdItem }));
        });

        it('should dispatch rejected action on failed creation', async () => {
            const errorMessage = 'Error creating data';
            kantorApi.create.mockRejectedValue(new Error(errorMessage));
            const payload = { data: {} };

            const thunk = createDataKantor(payload);
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toBe(errorMessage); // Verifikasi baris 26
        });
    });

    // ================== updateDataKantor ==================
    describe('updateDataKantor thunk', () => {
        it('should dispatch fulfilled action on successful update', async () => {
            const updatePayload = { id: 'kan-1', data: { namaKantor: 'Kantor Terupdate' } };
            const updatedItem = { id: 'kan-1', namaKantor: 'Kantor Terupdate' };
            kantorApi.update.mockResolvedValue(updatedItem);

            const thunk = updateDataKantor(updatePayload);
            await thunk(dispatch, getState, { rejectWithValue });

            expect(kantorApi.update).toHaveBeenCalledWith(updatePayload.id, updatePayload.data);
            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: updateDataKantor.fulfilled.type, payload: updatedItem }));
        });

        it('should dispatch rejected action on failed update', async () => {
            const errorMessage = 'Error updating data';
            kantorApi.update.mockRejectedValue(new Error(errorMessage));
            const updatePayload = { id: 'kan-1', data: {} };

            const thunk = updateDataKantor(updatePayload);
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toBe(errorMessage); // Verifikasi baris 35 & 36
        });
    });

    // ================== deleteDataKantor ==================
    describe('deleteDataKantor thunk', () => {
        it('should dispatch fulfilled action on successful deletion', async () => {
            const idsToDelete = ['kan-1'];
            const response = { success: true, ids: idsToDelete };
            kantorApi.delete.mockResolvedValue(response);
            const payload = { ids: idsToDelete };

            const thunk = deleteDataKantor(payload);
            await thunk(dispatch, getState, { rejectWithValue });

            expect(kantorApi.delete).toHaveBeenCalledWith(idsToDelete);
            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: deleteDataKantor.fulfilled.type, payload: response }));
        });

        it('should dispatch rejected action on failed deletion', async () => {
            const errorMessage = 'Error deleting data';
            kantorApi.delete.mockRejectedValue(new Error(errorMessage));
            const payload = { ids: ['kan-1'] };

            const thunk = deleteDataKantor(payload);
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toBe(errorMessage); // Verifikasi baris 44
        });
    });
});