import { divisionApi } from '../../../../src/entities/division/api/masterApi';
import { getData, getById, createData, updateData, deleteData } from '../../../../src/entities/division/redux/division.thunks';

// Mock seluruh modul API. Jest akan otomatis mengganti semua ekspor dengan mock functions.
jest.mock('../../../../src/entities/division/api/masterApi');

describe('Division Thunks', () => {
    let dispatch;
    let getState;
    let rejectWithValue;

    beforeEach(() => {
        dispatch = jest.fn();
        getState = jest.fn();
        rejectWithValue = jest.fn((payload) => ({ payload, meta: {}, error: {} }));
        jest.clearAllMocks();
    });

    // ================== getData ==================
    describe('getData thunk', () => {
        it('should dispatch fulfilled action when API call is successful', async () => {
            const mockResponse = { result: [{ id: 'div-1', nama: 'IT' }], totalRecords: 1 };
            divisionApi.getAll.mockResolvedValue(mockResponse);

            const thunk = getData({});
            await thunk(dispatch, getState, { rejectWithValue });

            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: getData.pending.type }));
            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: getData.fulfilled.type, payload: mockResponse }));
        });

        it('should dispatch rejected action when API call fails', async () => {
            const errorMessage = 'Failed to fetch';
            divisionApi.getAll.mockRejectedValue(new Error(errorMessage));

            const thunk = getData({});
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toBe(errorMessage);
            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: getData.rejected.type }));
        });
    });

    // ================== getById ==================
    describe('getById thunk', () => {
        it('should dispatch fulfilled action with item data', async () => {
            const mockItem = { id: 'div-1', nama: 'Finance' };
            divisionApi.getById.mockResolvedValue(mockItem);

            const thunk = getById('div-1');
            await thunk(dispatch, getState, { rejectWithValue });

            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: getById.fulfilled.type, payload: mockItem }));
        });

        it('should dispatch rejected action on failure', async () => {
            const errorMessage = 'Item not found';
            divisionApi.getById.mockRejectedValue(new Error(errorMessage));

            const thunk = getById('div-1');
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toBe(errorMessage); // Verifikasi baris 15
        });
    });

    // ================== createData ==================
    describe('createData thunk', () => {
        it('should dispatch fulfilled action on successful creation', async () => {
            const newData = { nama: 'Marketing' };
            const createdItem = { id: 'div-new', ...newData };
            divisionApi.create.mockResolvedValue(createdItem);

            const thunk = createData(newData);
            await thunk(dispatch, getState, { rejectWithValue });

            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: createData.fulfilled.type, payload: createdItem }));
        });

        it('should dispatch rejected action on failure', async () => {
            const errorMessage = 'Creation failed';
            divisionApi.create.mockRejectedValue(new Error(errorMessage));

            const thunk = createData({ name: 'test' });
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toBe(errorMessage); // Verifikasi baris 22
        });
    });

    // ================== updateData ==================
    describe('updateData thunk', () => {
        it('should dispatch fulfilled action on successful update', async () => {
            const updatePayload = { id: 'div-1', data: { nama: 'Human Resources' } };
            const updatedItem = { id: 'div-1', nama: 'Human Resources' };
            divisionApi.update.mockResolvedValue(updatedItem);

            const thunk = updateData(updatePayload);
            await thunk(dispatch, getState, { rejectWithValue });

            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: updateData.fulfilled.type, payload: updatedItem }));
        });

        it('should dispatch rejected action on failure', async () => {
            const errorMessage = 'Update failed';
            divisionApi.update.mockRejectedValue(new Error(errorMessage));

            const thunk = updateData({ id: '1', data: {} });
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toBe(errorMessage); // Verifikasi baris 29
        });
    });

    // ================== deleteData ==================
    describe('deleteData thunk', () => {
        it('should dispatch fulfilled action on successful deletion', async () => {
            const idsToDelete = ['div-1', 'div-2'];
            const response = { success: true, ids: idsToDelete };
            divisionApi.delete.mockResolvedValue(response);

            const thunk = deleteData(idsToDelete);
            await thunk(dispatch, getState, { rejectWithValue });

            expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: deleteData.fulfilled.type, payload: response }));
        });

        it('should dispatch rejected action on failure', async () => {
            const errorMessage = 'Deletion failed';
            divisionApi.delete.mockRejectedValue(new Error(errorMessage));

            const thunk = deleteData(['div-1']);
            const result = await thunk(dispatch, getState, { rejectWithValue });

            expect(result.payload).toBe(errorMessage); // Verifikasi baris 36
        });
    });
});