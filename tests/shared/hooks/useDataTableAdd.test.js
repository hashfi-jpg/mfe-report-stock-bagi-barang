import { renderHook, act } from '@testing-library/react';
import { useDataTableAdd, getSortOrder } from '../../../src/shared/hooks/useDataTableAdd';

describe('useDataTableAdd Hook', () => {
    // Properti dasar yang akan digunakan di banyak tes
    const mockColumns = [
        { field: 'id', header: 'ID' },
        { field: 'name', header: 'Name', filter: true },
        { field: 'category', header: 'Category', filter: true },
    ];

    const mockProps = {
        columns: mockColumns,
        value: [{ id: 1, name: 'Item 1', category: 'A' }],
        setCreateNewData: jest.fn(),
        onPage: jest.fn(),
        onSaveNew: jest.fn(),
        onSaveEdit: jest.fn(),
        perPageAllowed: [10, 25, 50],
        emptyDataModel: { id: 'new', name: '', category: '' },
        createNewData: false,
        editMode: false,
    };

    // Siapkan mock untuk event listener keyboard
    const map = {};
    beforeAll(() => {
        document.addEventListener = jest.fn((event, cb) => {
            map[event] = cb;
        });
        document.removeEventListener = jest.fn((event) => {
            delete map[event];
        });
    });

    // Bersihkan mock setelah setiap tes
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('menginisialisasi state awal dengan benar', () => {
        const { result } = renderHook(() => useDataTableAdd(mockProps));
        expect(result.current.op.current).toBeNull();
        expect(result.current.visibleColumns).toEqual([
            { field: 'id', header: 'ID', visible: true },
            { field: 'name', header: 'Name', visible: true },
            { field: 'category', header: 'Category', visible: true },
        ]);
        expect(result.current.isDisabled).toBe(false);
    });

    it('mengatur `isDisabled` menjadi true jika dalam mode `createNewData` atau `editMode`', () => {
        const { result: createResult } = renderHook(() => useDataTableAdd({ ...mockProps, createNewData: true }));
        expect(createResult.current.isDisabled).toBe(true);

        const { result: editResult } = renderHook(() => useDataTableAdd({ ...mockProps, editMode: true }));
        expect(editResult.current.isDisabled).toBe(true);
    });

    it('menambahkan `emptyDataModel` ke `displayData` saat `createNewData` adalah true', () => {
        const { result } = renderHook(() => useDataTableAdd({ ...mockProps, createNewData: true }));
        expect(result.current.displayData).toEqual([mockProps.emptyDataModel, ...mockProps.value]);
    });

    it('memanggil `setCreateNewData` dan `onPage` dengan benar saat `handleAdd` dieksekusi', () => {
        const propsWithPage = { ...mockProps, lazyState: { first: 10, page: 2, rows: 10 } };
        const { result } = renderHook(() => useDataTableAdd(propsWithPage));
        act(() => result.current.handleAdd());
        expect(propsWithPage.setCreateNewData).toHaveBeenCalledWith(true);
        expect(propsWithPage.onPage).toHaveBeenCalledWith({ first: 0, page: 1, rows: 10 });
    });

    it('mengubah visibilitas kolom tunggal dan semua kolom', () => {
        const { result } = renderHook(() => useDataTableAdd(mockProps));

        act(() => result.current.toggleColumnVisibility('name', false));
        expect(result.current.visibleColumns.find(c => c.field === 'name').visible).toBe(false);

        act(() => result.current.toggleAllColumns(false));
        expect(result.current.visibleColumns.every(c => !c.visible)).toBe(true);
    });

    it('seharusnya menghasilkan `headerGroup` dengan benar', () => {
        const groupedColumns = [
            { field: 'id', header: 'ID', group: 'General' },
            { field: 'sale', header: 'Sale', group: 'Sales Info', subGroup: 'Financials' },
        ];
        const { result } = renderHook(() => useDataTableAdd({ ...mockProps, columns: groupedColumns, useHeaderGrouping: true }));
        expect(result.current.headerGroup).not.toBeNull();
        expect(result.current.headerGroup.props.children).toHaveLength(3); // 3 baris header
    });

    it('mengatur ulang urutan kolom saat `handleColReorder` dipanggil', () => {
        const { result } = renderHook(() => useDataTableAdd(mockProps));
        const reorderEvent = {
            columns: [{ props: { field: 'name' } }, { props: { field: 'id' } }, { props: { field: 'category' } }]
        };
        act(() => result.current.handleColReorder(reorderEvent));
        expect(result.current.visibleColumns.map(c => c.field)).toEqual(['name', 'id', 'category']);
    });

    it('memanggil `onSaveNew` dan `onSaveEdit` dari event keyboard Ctrl+Enter', () => {
        // Test untuk onSaveNew
        const { unmount: unmountNew } = renderHook(() => useDataTableAdd({ ...mockProps, createNewData: true }));
        act(() => map.keydown({ key: 'Enter', ctrlKey: true, preventDefault: jest.fn() }));
        expect(mockProps.onSaveNew).toHaveBeenCalledTimes(1);
        unmountNew(); // Membersihkan event listener

        // Test untuk onSaveEdit
        const { unmount: unmountEdit } = renderHook(() => useDataTableAdd({ ...mockProps, editMode: true }));
        act(() => map.keydown({ key: 'Enter', ctrlKey: true, preventDefault: jest.fn() }));
        expect(mockProps.onSaveEdit).toHaveBeenCalledTimes(1);
        unmountEdit();
    });

    it('tidak crash saat Ctrl+Enter jika callback onSave tidak ada', () => {
        const propsWithoutCallbacks = { ...mockProps, createNewData: true, onSaveNew: undefined };
        const { unmount } = renderHook(() => useDataTableAdd(propsWithoutCallbacks));
        const event = { key: 'Enter', ctrlKey: true, preventDefault: jest.fn() };

        // Memastikan tidak ada error yang dilempar
        expect(() => act(() => map.keydown(event))).not.toThrow();
        unmount();
    });

    // --- Tes untuk Helper dan Cabang Logika Minor ---

    it('mengembalikan nilai yang benar dari getSortOrder', () => {
        expect(getSortOrder('asc')).toBe(1);
        expect(getSortOrder('desc')).toBe(-1);
        expect(getSortOrder(null)).toBeNull();
        expect(getSortOrder('invalid')).toBeNull();
    });

    it('menghasilkan paginator template yang benar untuk mode lazy dengan data kosong', () => {
        const { result } = renderHook(() => useDataTableAdd({ ...mockProps, useLazy: true, totalRecords: 0 }));
        const template = result.current.paginationTemplate;
        const dropdown = template.RowsPerPageDropdown({ value: 10, onChange: jest.fn() });

        // Ekstrak text content dari komponen React
        const textContent = dropdown.props.children[1].props.children;
        expect(textContent).toBe('0-0 of 0');
    });

    it('menghasilkan paginator template yang benar untuk mode non-lazy dengan data kosong', () => {
        const { result } = renderHook(() => useDataTableAdd({ ...mockProps, useLazy: false, value: [] }));
        const template = result.current.paginationTemplate;
        const dropdown = template.RowsPerPageDropdown({ value: 10, onChange: jest.fn() });
        const textContent = dropdown.props.children[1].props.children;
        expect(textContent).toBe('0-0 of 0');
    });
});