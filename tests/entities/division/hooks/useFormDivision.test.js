import { renderHook, act } from '@testing-library/react';
import { useFormDivision } from '../../../../src/entities/division/hooks/useFormDivision'; // Sesuaikan path import
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { useRevoAppContext } from '@revoapp/revoapp';
import * as divisionThunks from '../../../../src/entities/division/redux/division.thunks';
import * as kantorThunks from '../../../../src/entities/division/redux/kantor.thunks';

// --- Mocking Dependencies ---
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useNavigate: () => mockNavigate,
}));

const mockDispatch = jest.fn();
jest.mock('react-redux', () => ({
    ...jest.requireActual('react-redux'),
    useDispatch: () => mockDispatch,
}));

const mockShowRevoAppToast = jest.fn();
jest.mock('@revoapp/revoapp', () => ({
    useRevoAppContext: () => ({
        showRevoAppToast: mockShowRevoAppToast,
    }),
}));

const mockReset = jest.fn();
const mockTrigger = jest.fn();
const mockHandleSubmit = jest.fn((callback) => callback);
jest.mock('react-hook-form', () => ({
    useForm: jest.fn(),
}));

jest.mock('../../../../src/entities/division/redux/division.thunks');
jest.mock('../../../../src/entities/division/redux/kantor.thunks');


// --- Test Suite ---
describe('useFormDivision Hook', () => {

    const mockSetActiveIndex = jest.fn();
    const sampleDivisionData = {
        id: 'div-123',
        kode: 'D-01',
        nama: 'Divisi Teknologi',
        tanggalDidirikan: new Date('2025-08-01T00:00:00.000Z'),
    };
    const sampleKantorData = [{ id: 'k-01', namaKantor: 'Kantor Pusat', isPrimary: true }];

    // ✨ FIX: Definisikan mock dasar di sini agar bisa digunakan kembali
    const defaultUseFormMock = {
        control: {},
        handleSubmit: mockHandleSubmit,
        reset: mockReset,
        trigger: mockTrigger,
        formState: { errors: {}, isValid: true, isDirty: true },
    };

    beforeEach(() => {
        jest.clearAllMocks();

        mockDispatch.mockReturnValue({
            unwrap: () => Promise.resolve({ id: 'new-div-id', data: sampleKantorData }),
        });

        // Gunakan mock dasar yang sudah didefinisikan
        useForm.mockReturnValue(defaultUseFormMock);
    });

    // =================================
    // Test untuk Mode 'Create'
    // =================================
    describe('Create Mode', () => {
        it('should initialize correctly and set page title', () => {
            const { result } = renderHook(() => useFormDivision({ mode: 'create' }));
            expect(result.current.pageTitle).toBe('Create Division');
        });

        it('should handle successful submission', async () => {
            const { result } = renderHook(() => useFormDivision({ mode: 'create', setActiveIndex: mockSetActiveIndex }));
            act(() => {
                result.current.setKantorInMemory(sampleKantorData);
            });
            await act(async () => {
                await result.current.handleSubmit(sampleDivisionData);
            });

            expect(divisionThunks.createData).toHaveBeenCalled();
            expect(kantorThunks.createDataKantor).toHaveBeenCalledTimes(sampleKantorData.length);
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', 'Data divisi dan kantor berhasil dibuat');
            expect(mockNavigate).toHaveBeenCalledWith('/app/sample/division');
        });

        it('should show validation error if form is not valid', async () => {
            // ✨ FIX: Gunakan objek mock dasar dan timpa properti yang diperlukan
            useForm.mockReturnValueOnce({
                ...defaultUseFormMock,
                formState: { errors: {}, isValid: false, isDirty: true },
            });

            const { result } = renderHook(() => useFormDivision({ mode: 'create', setActiveIndex: mockSetActiveIndex }));
            await act(async () => {
                await result.current.handleSubmit({});
            });

            expect(mockSetActiveIndex).toHaveBeenCalledWith(1);
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Kantor belum diisi.');
        });

        it('should show error if no office is added', async () => {
            const { result } = renderHook(() => useFormDivision({ mode: 'create', setActiveIndex: mockSetActiveIndex }));
            await act(async () => {
                await result.current.handleSubmit(sampleDivisionData);
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Kantor belum diisi.');
            expect(divisionThunks.createData).not.toHaveBeenCalled();
        });

        it('should show error if no primary office is set', async () => {
            const { result } = renderHook(() => useFormDivision({ mode: 'create', setActiveIndex: mockSetActiveIndex }));
            act(() => {
                result.current.setKantorInMemory([{ id: 'k-02', namaKantor: 'Cabang', isPrimary: false }]);
            });
            await act(async () => {
                await result.current.handleSubmit(sampleDivisionData);
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Kantor wajib memiliki primary.');
        });
    });

    // =================================
    // Test untuk Mode 'Edit' dan 'View'
    // =================================
    describe('Edit and View Modes', () => {
        it('should fetch and set data correctly in edit mode', async () => {
            mockDispatch
                .mockReturnValueOnce({ unwrap: () => Promise.resolve(sampleDivisionData) })
                .mockReturnValueOnce({ unwrap: () => Promise.resolve({ data: sampleKantorData }) });

            const { result } = renderHook(() => useFormDivision({ mode: 'edit', id: 'div-123' }));

            await act(async () => {});

            expect(divisionThunks.getById).toHaveBeenCalledWith('div-123');
            expect(kantorThunks.getDataKantorByDivisionId).toHaveBeenCalledWith('div-123');
            expect(mockReset).toHaveBeenCalledWith(expect.objectContaining({ id: 'div-123', tanggalDidirikan: expect.any(Date) }));
            expect(result.current.pageTitle).toBe('Edit Division');
            expect(result.current.kantorInMemory).toEqual(sampleKantorData);
        });

        it('should set page title for view mode', async () => {
            mockDispatch.mockReturnValue({ unwrap: () => Promise.resolve(sampleDivisionData) });
            const { result } = renderHook(() => useFormDivision({ mode: 'view', id: 'div-123' }));
            await act(async () => {});
            expect(result.current.pageTitle).toBe('View Division');
        });

        it('should handle successful update in edit mode', async () => {
            mockDispatch.mockReturnValue({ unwrap: () => Promise.resolve({}) });
            const { result } = renderHook(() => useFormDivision({ mode: 'edit', id: 'div-123' }));
            act(() => {
                result.current.setKantorInMemory(sampleKantorData);
            });
            await act(async () => {
                await result.current.handleSubmit({ ...sampleDivisionData, nama: 'Nama Baru' });
            });
            expect(divisionThunks.updateData).toHaveBeenCalledWith({ id: 'div-123', data: expect.any(Object) });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', 'Data divisi berhasil diperbarui');
            expect(mockNavigate).toHaveBeenCalledWith('/app/sample/division');
        });

        it('should handle data fetch failure', async () => {
            mockDispatch.mockReturnValue({ unwrap: () => Promise.reject(new Error('Fetch Error')) });
            renderHook(() => useFormDivision({ mode: 'edit', id: 'div-123' }));
            await act(async () => {});
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Gagal memuat data.');
        });
    });

    // =================================
    // Test untuk Fungsionalitas Lain
    // =================================
    describe('Other Functionalities', () => {
        it('should handle successful deletion', async () => {
            const { result } = renderHook(() => useFormDivision({ mode: 'edit', id: 'div-123' }));
            await act(async () => {
                await result.current.handleDelete();
            });
            expect(divisionThunks.deleteData).toHaveBeenCalledWith(['div-123']);
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('success', 'Berhasil', 'Data berhasil dihapus');
            expect(mockNavigate).toHaveBeenCalledWith('/app/sample/division');
        });

        it('should handle deletion failure', async () => {
            mockDispatch.mockReturnValue({ unwrap: () => Promise.reject(new Error('Delete Error')) });
            const { result } = renderHook(() => useFormDivision({ mode: 'edit', id: 'div-123' }));
            await act(async () => {
                await result.current.handleDelete();
            });
            expect(mockShowRevoAppToast).toHaveBeenCalledWith('error', 'Error', 'Gagal menghapus data');
        });

        it('should navigate back', () => {
            const { result } = renderHook(() => useFormDivision({}));
            result.current.handleNavigateBack();
            expect(mockNavigate).toHaveBeenCalledWith('/app/sample/division');
        });

        it('should navigate to edit page', () => {
            const { result } = renderHook(() => useFormDivision({ mode: 'view', id: 'div-123' }));
            result.current.handleNavigateToEdit();
            expect(mockNavigate).toHaveBeenCalledWith('/app/sample/division/edit/div-123');
        });
    });
});