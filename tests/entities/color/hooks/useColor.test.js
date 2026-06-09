import { renderHook, act } from '@testing-library/react';
import { useColor } from '../../../../src/entities/color/hooks/useColor';
import * as redux from 'react-redux';
import * as thunks from '../../../../src/entities/color/redux/color.thunks';
import * as reducer from '../../../../src/entities/color/redux/color.reducer';
import * as services from '../../../../src/shared/services/base64ToExcel';

// Mock dependensi eksternal
const mockShowRevoAppToast = jest.fn();
const mockShowRevoConfirmDialog = jest.fn();

jest.mock('react-redux', () => ({
    useSelector: jest.fn(),
    useDispatch: jest.fn(),
}));
jest.mock('@revoapp/revoapp', () => ({
    useMenuPermissions: jest.fn(() => ({ permissions: { canCreate: true, canUpdate: true, canDelete: true, canUpload: true } })),
    useRevoAppContext: () => ({
        showRevoAppToast: mockShowRevoAppToast,
        showRevoConfirmDialog: mockShowRevoConfirmDialog,
    }),
}));
jest.mock('../../../../src/entities/color/redux/color.thunks', () => ({
    getData: jest.fn(),
    addData: jest.fn(),
    updateData: jest.fn(),
    deleteSelectedData: jest.fn(),
    uploadDataBE: jest.fn(),
}));
jest.mock('../../../../src/entities/color/redux/color.reducer', () => ({
    resetLazyState: jest.fn(),
    setLazyState: jest.fn(),
    setSelectedColor: jest.fn(),
}));
jest.mock('../../../../src/shared/services/base64ToExcel');

// Definisikan mock BroadcastChannel secara global untuk semua tes
const mockBroadcastChannel = {
    postMessage: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    close: jest.fn()
};
global.BroadcastChannel = jest.fn(() => mockBroadcastChannel);


describe('useColor Hook', () => {
    let dispatchMock;
    const menuUrl = '/app/master/color';

    beforeEach(() => {
        jest.clearAllMocks();
        dispatchMock = jest.fn(() => ({
            unwrap: () => Promise.resolve({ result: [] }), // Default resolve
        }));
        redux.useDispatch.mockReturnValue(dispatchMock);
        redux.useSelector.mockImplementation((callback) =>
            callback({
                color: {
                    colors: [],
                    loading: false,
                    totalRecords: 0,
                    lazyState: { first: 0, rows: 25, page: 1 },
                },
            })
        );
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('Initialization and Data Fetching', () => {
        let predictableTabId;

        beforeEach(() => {
            predictableTabId = `Tab- predictable-id`; // ID yang bisa ditebak
            jest.spyOn(Storage.prototype, 'getItem').mockImplementation(key => {
                if (key === 'tab-id') {
                    return predictableTabId;
                }
                return null;
            });
        });

        it('should call resetLazyState and loadData on initial render', () => {
            renderHook(() => useColor(menuUrl));
            // ✨ FIX 1: Hapus ekspektasi untuk setItem karena tidak ada di hook
            expect(reducer.resetLazyState).toHaveBeenCalled();
            expect(thunks.getData).toHaveBeenCalled();
        });

        it('should handle multi-tab broadcast message for created data from a DIFFERENT tab', () => {
            renderHook(() => useColor(menuUrl));
            act(() => {
                const handleMessage = mockBroadcastChannel.addEventListener.mock.calls[0][1];
                handleMessage({
                    data: {
                        type: 'event.mfe-sample.color.created',
                        payload: { sourceTabId: 'Tab-DIFFERENT-ID' }
                    }
                });
            });
            expect(mockShowRevoConfirmDialog).toHaveBeenCalledWith(
                'Multi-Tab',
                'Terdapat mutasi data di tab lain, apakah anda ingin melakukan reload data?',
                expect.any(Function)
            );
        });

        it('should IGNORE multi-tab broadcast message for created data from the SAME tab', () => {
            renderHook(() => useColor(menuUrl));
            act(() => {
                const handleMessage = mockBroadcastChannel.addEventListener.mock.calls[0][1];
                handleMessage({
                    data: {
                        type: 'event.mfe-sample.color.created',
                        payload: { sourceTabId: predictableTabId } // ID Tab yang sama
                    }
                });
            });
            expect(mockShowRevoConfirmDialog).not.toHaveBeenCalled();
        });

        it('should RELOAD data from broadcast message from the SAME tab', () => {
            renderHook(() => useColor(menuUrl));
            expect(thunks.getData).toHaveBeenCalledTimes(1); // Panggilan awal

            act(() => {
                const handleMessage = mockBroadcastChannel.addEventListener.mock.calls[0][1];
                // ✨ FIX 2: Gunakan tipe event yang benar sesuai implementasi di useColor.js
                handleMessage({
                    data: {
                        type: 'event.mfe-sample.cabang-dropdown.request-reload-data',
                        payload: { sourceTabId: predictableTabId } // ID Tab yang sama
                    }
                });
            });

            // Verifikasi bahwa dialog TIDAK dipanggil, dan loadData dipanggil lagi
            expect(mockShowRevoConfirmDialog).not.toHaveBeenCalled();
            expect(thunks.getData).toHaveBeenCalledTimes(2); // Panggilan kedua dari broadcast
        });
    });

    // ... Sisa file tes Anda tetap sama ...
    describe('Form and Validation', () => {
        it('should show toast error if validation fails on new data save', async () => {
            const { result } = renderHook(() => useColor(menuUrl));
            await act(async () => {
                await result.current.onSaveNewData();
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Field Kode Warna wajib diisi');
            expect(thunks.addData).not.toHaveBeenCalled();
        });

        it('should show toast error if description is empty on new data save', async () => {
            const { result } = renderHook(() => useColor(menuUrl));
            act(() => result.current.setVcode('VALID_CODE'));
            await act(async () => {
                await result.current.onSaveNewData();
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Field Deskripsi wajib diisi');
            expect(thunks.addData).not.toHaveBeenCalled();
        });
    });

    describe('CRUD Operations', () => {
        it('should save new data successfully', async () => {
            const { result } = renderHook(() => useColor(menuUrl));
            act(() => {
                result.current.handleStartNew(true);
            });

            expect(result.current.createNewData).toBe(true);
            expect(result.current.vcode).toBe('');
            expect(result.current.vdescription).toBe('');

            act(() => {
                result.current.setVcode('RED');
                result.current.setVdescription('Merah');
            });

            await act(async () => {
                await result.current.onSaveNewData();
            });

            expect(thunks.addData).toHaveBeenCalledWith({ rowVersion: "", vcode: 'RED', vcreateby: "", vdescription: 'Merah', vmodifiedby: "" });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', 'Tambah data Warna Berhasil');
            expect(mockBroadcastChannel.postMessage).toHaveBeenCalledTimes(1);
            expect(result.current.createNewData).toBe(false);
        });

        it('should save edited data successfully', async () => {
            const { result } = renderHook(() => useColor(menuUrl));
            const rowToEdit = { id: '1', vcode: 'BLUE', vdescription: 'Biru' };
            act(() => result.current.handleStartEditing(rowToEdit));
            act(() => {
                result.current.setVcode('NAVY');
                result.current.setVdescription('Biru Dongker');
            });
            await act(async () => {
                await result.current.onSaveEditing();
            });
            expect(thunks.updateData).toHaveBeenCalledWith({
                id: '1',
                data: expect.objectContaining({ vcode: 'NAVY', vdescription: 'Biru Dongker' }),
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', 'Update data Warna Berhasil');
            expect(result.current.editMode).toBe(false);
        });

        it('should invalid edited data', async () => {
            const { result } = renderHook(() => useColor(menuUrl));
            const rowToEdit = { id: '1', vcode: 'BLUE', vdescription: 'Biru' };
            act(() => result.current.handleStartEditing(rowToEdit));
            act(() => {
                result.current.setVcode('');
                result.current.setVdescription('');
            });
            await act(async () => {
                await result.current.onSaveEditing();
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Field Kode Warna wajib diisi');
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Field Deskripsi wajib diisi');
        });

        it('should handle error save edited', async () => {
            dispatchMock.mockReturnValue({ unwrap: () => Promise.reject({ message: 'Save Edited Error' }) });
            const { result } = renderHook(() => useColor(menuUrl));
            const rowToEdit = { id: '1', vcode: 'BLUE', vdescription: 'Biru' };
            act(() => result.current.handleStartEditing(rowToEdit));
            await act(async () => {
                await result.current.onSaveEditing();
            });
            expect(thunks.updateData).toHaveBeenCalledWith({
                id: '1',
                data: expect.objectContaining({ vcode: 'BLUE', vdescription: 'Biru' }),
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Terjadi kegagalan. Ket.[Save Edited Error]');
        });

        it('should handle single item deletion (deleteTOP)', async () => {
            const { result } = renderHook(() => useColor(menuUrl));
            await act(async () => {
                await result.current.deleteTOP({ id: '1' });
            });
            expect(thunks.deleteSelectedData).toHaveBeenCalledWith([{ id: '1' }]);
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', 'Hapus data Warna Berhasil');
        });

        it('should handle multiple item deletion (onDeleteSelected)', async () => {
            const { result } = renderHook(() => useColor(menuUrl));
            const itemsToDelete = [{ id: '1' }, { id: '2' }];
            act(() => result.current.setSelectedItems(itemsToDelete));
            await act(async () => {
                await result.current.onDeleteSelected();
            });
            expect(thunks.deleteSelectedData).toHaveBeenCalledWith(itemsToDelete);
            expect(result.current.selectedItems).toEqual([]);
        });

        it('should handle error when deleting multiple selected items', async () => {
            dispatchMock.mockReturnValue({ unwrap: () => Promise.reject({ message: 'Bulk delete failed' }) });
            const { result } = renderHook(() => useColor(menuUrl));
            act(() => result.current.setSelectedItems([{ id: '1', rowVersion: 'v1' }]));
            await act(async () => {
                await result.current.onDeleteSelected();
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Terjadi kegagalan. Ket.[Bulk delete failed]');
        });
    });

    describe('Error Handling', () => {
        it('should handle generic error on save', async () => {
            dispatchMock.mockReturnValue({ unwrap: () => Promise.reject({ message: 'Network Error' }) });
            const { result } = renderHook(() => useColor(menuUrl));
            act(() => {
                result.current.setVcode('FAIL');
                result.current.setVdescription('FAIL_DESC');
            });
            await act(async () => {
                await result.current.onSaveNewData();
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Terjadi kegagalan. Ket.[Network Error]');
        });

        it('should handle error with response.data.message', async () => {
            const error = { response: { data: { message: 'Server Error' } } };
            dispatchMock.mockReturnValue({ unwrap: () => Promise.reject(error) });
            const { result } = renderHook(() => useColor(menuUrl));
            await act(async () => {
                await result.current.deleteTOP({ id: '1' });
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Terjadi kegagalan. Ket.[Server Error]');
        });
    });

    describe('Upload and Export', () => {
        it('should handle successful upload', async () => {
            const { result } = renderHook(() => useColor(menuUrl));
            const fileData = { fileName: 'test.xlsx', fileType: 'xlsx', fileExtension: 'xlsx', base64Data: '...' };
            await act(async () => await result.current.onUpload(fileData));
            expect(thunks.uploadDataBE).toHaveBeenCalled();
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', 'Unggah File Warna Berhasil');
        });

        it('should handle upload error with file download', async () => {
            const errorResponse = { data: { file: 'base64string', message: 'Invalid data' } };
            dispatchMock.mockReturnValue({ unwrap: () => Promise.reject(errorResponse) });
            const { result } = renderHook(() => useColor(menuUrl));
            await act(async () => await result.current.onUpload({}));
            expect(services.base64ToExcel).toHaveBeenCalled();
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', expect.stringContaining('Proses Unggah File tidak berhasil'));
        });

        it('should handle upload error without file download', async () => {
            dispatchMock.mockReturnValue({ unwrap: () => Promise.reject({ message: 'General Error' }) });
            const { result } = renderHook(() => useColor(menuUrl));
            await act(async () => await result.current.onUpload({}));
            expect(services.base64ToExcel).not.toHaveBeenCalled();
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Terjadi kegagalan. Ket.[General Error]');
        });

        it('should handle export for selected items', async () => {
            const { result } = renderHook(() => useColor(menuUrl));
            const selected = [{ id: 1, vcode: 'RED' }];
            act(() => result.current.setSelectedItems(selected));
            let exportResult;
            await act(async () => {
                exportResult = await result.current.onExportData(true);
            });
            expect(exportResult.rows).toEqual(selected);
        });

        it('should handle export for all items', async () => {
            const { result } = renderHook(() => useColor(menuUrl));
            let exportResult;
            await act(async () => {
                exportResult = await result.current.onExportData(false);
            });
            expect(thunks.getData).toHaveBeenCalledTimes(3); // Initial load + export
            expect(exportResult).toBeDefined();
        });



        it('should show error if no data to export', async () => {
            redux.useSelector.mockImplementation((callback) => callback({ color: { colors: [], totalRecords: 0 } }));
            dispatchMock.mockReturnValue({ unwrap: () => Promise.resolve({ result: [] }) });
            const { result } = renderHook(() => useColor(menuUrl));
            let exportResult;
            await act(async () => {
                exportResult = await result.current.onExportData();
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Tidak ada data untuk diekspor');
            expect(exportResult).toBeNull();
        });

        it('should handle error during export data process', async () => {
            dispatchMock.mockReturnValue({ unwrap: () => Promise.reject({ message: 'Export Failed' }) });
            const { result } = renderHook(() => useColor(menuUrl));
            await act(async () => {
                await result.current.onExportData(false);
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Terjadi kegagalan. Ket.[Export Failed]');
        });
    });

    describe('UI State Handlers', () => {
        it('should reset form state on handleStartNew', () => {
            const { result } = renderHook(() => useColor(menuUrl));

            act(() => result.current.handleStartNew(true));

            expect(result.current.vcode).toBe('');
            expect(result.current.vdescription).toBe('');
            expect(result.current.vcodeValid).toBe(true);
            expect(result.current.vdescriptionValid).toBe(true);
            expect(result.current.createNewData).toBe(true);
        });

        it('should set state correctly on handleStartEditing', () => {
            const { result } = renderHook(() => useColor(menuUrl));
            const rowData = { id: 1, vcode: 'TEST', vdescription: 'Test Desc' };
            act(() => result.current.handleStartEditing(rowData));
            expect(result.current.editMode).toBe(true);
            expect(result.current.editingRow).toEqual(rowData);
            expect(result.current.vcode).toBe('TEST');
            expect(result.current.vdescription).toBe('Test Desc');
            expect(dispatchMock).toHaveBeenCalledWith(reducer.setSelectedColor(rowData));
        });

        it('should reset state on handleCancelEditing', () => {
            const { result } = renderHook(() => useColor(menuUrl));
            act(() => {
                result.current.setEditMode(true);
                result.current.setVcode('TEST');
            });
            act(() => result.current.handleCancelEditing());
            expect(result.current.editMode).toBe(false);
            expect(result.current.vcode).toBe('');
            expect(dispatchMock).toHaveBeenCalledWith(reducer.setSelectedColor(null));
        });
    });
});