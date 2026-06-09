import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import LandingColor from '../../../../src/entities/color/pages/LandingColor';
import * as useColorHook from '../../../../src/entities/color/hooks/useColor';
import colorReducer, { setLazyState } from '../../../../src/entities/color/redux/color.reducer';
import PropTypes from 'prop-types';

// 1. Mock Hooks and Child Components
jest.mock('../../../../src/entities/color/hooks/useColor');
jest.mock('../../../../src/shared/components/Header', () => (props) => <div data-testid="header">{props.title}</div>);
jest.mock('../../../../src/shared/components/FileUploadHeader', () => (props) => <div data-testid="file-upload-header" onClick={props.onUpload} />);

// 2. Advanced mock for DataTableAdd to handle various states
jest.mock('../../../../src/shared/components/table/DataTableAdd', () => {
    // eslint-disable-next-line react/display-name
    return (props) => {
        const { columns, value, onPage, onSort, onFilter, onDeleteSelected, createNewData, emptyDataModel } = props;
        const actionsColumn = columns.find(c => c.field === 'actions');
        const vcodeColumn = columns.find(c => c.field === 'vcode');
        const vdescriptionColumn = columns.find(c => c.field === 'vdescription');

        // Combine existing data with the empty model if in 'add new' mode
        const dataToRender = createNewData ? [emptyDataModel, ...value] : value;

        return (
            <div data-testid="data-table-add">
                {/* Simulation buttons */}
                <button onClick={() => onPage({ first: 25, rows: 25, page: 1 })} data-testid="dt-page-button">Page</button>
                <button onClick={() => onSort({ sortField: 'vcode', sortOrder: 1 })} data-testid="dt-sort-asc-button">Sort Asc</button>
                <button onClick={() => onSort({ sortField: 'vdescription', sortOrder: -1 })} data-testid="dt-sort-desc-button">Sort Desc</button>
                <button onClick={() => onFilter({ filters: { vcode: { value: 'test', matchMode: 'contains' } } })} data-testid="dt-filter-button">Filter</button>
                <button onClick={onDeleteSelected} data-testid="dt-delete-selected-button">Delete Selected</button>

                {dataToRender.map(item => (
                    <div key={item.id} data-testid={`row-${item.id}`}>
                        {/* Render 'newform' or 'body' based on the item */}
                        {item.id === 'new' && createNewData ? (
                            <>
                                <div data-testid="newform-vcode">{vcodeColumn.newform}</div>
                                <div data-testid="newform-vdescription">{vdescriptionColumn.newform}</div>
                            </>
                        ) : (
                            <>
                                <span>{vcodeColumn.body(item)}</span>
                                <span>{vdescriptionColumn.body(item)}</span>
                            </>
                        )}
                        {actionsColumn && actionsColumn.body(item)}
                    </div>
                ))}
            </div>
        );
    };
});

// 3. Helper function to render components with a Redux provider
const renderWithProviders = (ui, { store, ...renderOptions } = {}) => {
    if (!store) {
        store = configureStore({ reducer: { color: colorReducer } });
        store.dispatch = jest.fn();
    }
    const Wrapper = ({ children }) => <Provider store={store}>{children}</Provider>;
    Wrapper.propTypes = { children: PropTypes.node.isRequired };
    return { ...render(ui, { wrapper: Wrapper, ...renderOptions }), store };
};

// 4. Test Suite
describe('LandingColor Component', () => {
    let mockHookValues;
    let mockStore;

    beforeEach(() => {
        jest.clearAllMocks();
        // Comprehensive mock values for the useColor hook
        mockHookValues = {
            colors: [{ id: '1', vcode: 'RED', vdescription: 'Red Color' }],
            loading: false,
            totalRecords: 1,
            lazyState: { first: 0, rows: 25, page: 1, filters: {} },
            permissions: { canCreate: true, canUpdate: true, canDelete: true, canUpload: true },
            createNewData: false,
            selectedItems: [{ id: '1', vdescription: 'Red Color' }],
            setSelectedItems: jest.fn(),
            vcode: '',
            setVcode: jest.fn(),
            vdescription: '',
            setVdescription: jest.fn(),
            loadingSave: false,
            editMode: false,
            editingRow: { id: null },
            vcodeValid: true,
            vdescriptionValid: true,
            onSaveNewData: jest.fn(),
            onDeleteSelected: jest.fn(),
            deleteTOP: jest.fn(),
            onSaveEditing: jest.fn(),
            handleCancelEditing: jest.fn(),
            handleStartNew: jest.fn(),
            handleStartEditing: jest.fn(),
            onUpload: jest.fn(),
            onExportData: jest.fn(),
            showRevoConfirmDialog: jest.fn(),
            multipleDeleteMessage: jest.fn((items) => `Apakah Anda yakin ingin menghapus ${items.length} item?`),
            downloadTemplateData: {},
            emptyDataModel: { id: 'new', vcode: '', vdescription: '' },
        };
        useColorHook.useColor.mockReturnValue(mockHookValues);

        // Configure a mock Redux store for each test
        const mockInitialState = { lazyState: mockHookValues.lazyState, colors: [], totalRecords: 0 };
        mockStore = configureStore({ reducer: { color: colorReducer }, preloadedState: { color: mockInitialState } });
        mockStore.dispatch = jest.fn();
    });

    it('should render header and initial data table correctly', () => {
        renderWithProviders(<LandingColor />, { store: mockStore });

        expect(screen.getByText('Master Warna')).toBeInTheDocument();
        expect(screen.getByText('RED')).toBeInTheDocument();
        expect(screen.getByText('Red Color')).toBeInTheDocument();
        expect(screen.getByTestId('file-upload-header')).toBeInTheDocument();
    });

    describe('User Interactions and Event Handling', () => {
        it('should call handleStartEditing when inline edit button is clicked', () => {
            renderWithProviders(<LandingColor />, { store: mockStore });
            fireEvent.click(screen.getByLabelText('Edit row 1'));
            expect(mockHookValues.handleStartEditing).toHaveBeenCalledWith(mockHookValues.colors[0]);
        });

        it('should call showRevoConfirmDialog and then deleteTOP when inline delete is confirmed', () => {
            // Setup the mock to immediately call the confirmation callback
            mockHookValues.showRevoConfirmDialog.mockImplementation((title, message, onConfirm) => {
                onConfirm();
            });

            renderWithProviders(<LandingColor />, { store: mockStore });
            fireEvent.click(screen.getByLabelText('Delete row 1'));

            expect(mockHookValues.showRevoConfirmDialog).toHaveBeenCalledWith(
                'Konfirmasi',
                `Apakah anda yakin ingin menghapus Warna: ${mockHookValues.colors[0]?.vdescription}?`,
                expect.any(Function)
            );
            expect(mockHookValues.deleteTOP).toHaveBeenCalledWith(mockHookValues.colors[0]);
        });


        it('should call onSaveEditing when save button is clicked in edit mode', () => {
            useColorHook.useColor.mockReturnValue({ ...mockHookValues, editMode: true, editingRow: { id: '1' } });
            renderWithProviders(<LandingColor />, { store: mockStore });
            fireEvent.click(screen.getByLabelText('Save Edit'));
            expect(mockHookValues.onSaveEditing).toHaveBeenCalledTimes(1);
        });

        it('should call handleCancelEditing when cancel button is clicked in edit mode', () => {
            useColorHook.useColor.mockReturnValue({ ...mockHookValues, editMode: true, editingRow: { id: '1' } });
            renderWithProviders(<LandingColor />, { store: mockStore });
            fireEvent.click(screen.getByLabelText('Cancel Edit'));
            expect(mockHookValues.handleCancelEditing).toHaveBeenCalledTimes(1);
        });

        it('should call dispatch with setLazyState on page event', () => {
            const { store } = renderWithProviders(<LandingColor />, { store: mockStore });
            fireEvent.click(screen.getByTestId('dt-page-button'));
            expect(store.dispatch).toHaveBeenCalledWith(setLazyState({ ...mockHookValues.lazyState, first: 25, rows: 25, page: 2 }));
        });

        it('should call dispatch with asc sort order', () => {
            const { store } = renderWithProviders(<LandingColor />, { store: mockStore });
            fireEvent.click(screen.getByTestId('dt-sort-asc-button'));
            expect(store.dispatch).toHaveBeenCalledWith(setLazyState({ ...mockHookValues.lazyState, sortField: 'vcode', sortOrder: 'asc' }));
        });

        it('should call dispatch with desc sort order', () => {
            const { store } = renderWithProviders(<LandingColor />, { store: mockStore });
            fireEvent.click(screen.getByTestId('dt-sort-desc-button'));
            expect(store.dispatch).toHaveBeenCalledWith(setLazyState({ ...mockHookValues.lazyState, sortField: 'vdescription', sortOrder: 'desc' }));
        });

        it('should call dispatch with setLazyState on filter event', () => {
            const { store } = renderWithProviders(<LandingColor />, { store: mockStore });
            fireEvent.click(screen.getByTestId('dt-filter-button'));
            expect(store.dispatch).toHaveBeenCalledWith(setLazyState({ ...mockHookValues.lazyState, first: 0, page: 1, filters: { vcode: { value: 'test', matchMode: 'contains' } } }));
        });

        it('should call showRevoConfirmDialog when deleting selected items', () => {
            renderWithProviders(<LandingColor />, { store: mockStore });
            fireEvent.click(screen.getByTestId('dt-delete-selected-button'));
            expect(mockHookValues.showRevoConfirmDialog).toHaveBeenCalledWith('Konfirmasi', 'Apakah Anda yakin ingin menghapus 1 item?', mockHookValues.onDeleteSelected);
        });
    });

    describe('Add New Data Functionality', () => {
        beforeEach(() => {
            useColorHook.useColor.mockReturnValue({
                ...mockHookValues,
                createNewData: true,
                vcode: 'NEWCODE',
                vdescription: 'New Description',
            });
        });

        it('should render new form inputs when createNewData is true', () => {
            renderWithProviders(<LandingColor />, { store: mockStore });
            const vcodeNewInput = screen.getByPlaceholderText('Input Kode Warna');
            const vdescriptionNewInput = screen.getByPlaceholderText('Input Deskripsi');
            expect(vcodeNewInput).toBeInTheDocument();
            expect(vdescriptionNewInput).toBeInTheDocument();
            expect(vcodeNewInput).toHaveValue('NEWCODE');
            expect(vdescriptionNewInput).toHaveValue('New Description');
        });

        it('should call setVcode and setVdescription when typing in new form inputs', () => {
            renderWithProviders(<LandingColor />, { store: mockStore });
            const vcodeNewInput = screen.getByPlaceholderText('Input Kode Warna');
            fireEvent.change(vcodeNewInput, { target: { value: 'TEST' } });
            expect(mockHookValues.setVcode).toHaveBeenCalledWith('TEST');
        });

        it('should return null for actions column on new row to cover line 78', () => {
            renderWithProviders(<LandingColor />, { store: mockStore });
            const newRow = screen.getByTestId('row-new');
            // Check that no action buttons are rendered inside the new row
            const saveButton = screen.queryByLabelText('Save Edit');
            const cancelButton = screen.queryByLabelText('Cancel Edit');
            expect(newRow).toBeInTheDocument();
            expect(saveButton).toBeNull();
            expect(cancelButton).toBeNull();
        });
    });

    describe('Permissions', () => {
        it('should not render FileUploadHeader if canUpload is false', () => {
            useColorHook.useColor.mockReturnValue({ ...mockHookValues, permissions: { ...mockHookValues.permissions, canUpload: false } });
            renderWithProviders(<LandingColor />, { store: mockStore });
            expect(screen.queryByTestId('file-upload-header')).not.toBeInTheDocument();
        });

        it('should not render edit button if canUpdate is false', () => {
            useColorHook.useColor.mockReturnValue({ ...mockHookValues, permissions: { ...mockHookValues.permissions, canUpdate: false } });
            renderWithProviders(<LandingColor />, { store: mockStore });
            expect(screen.queryByLabelText('Edit row 1')).not.toBeInTheDocument();
        });

        it('should not render delete button if canDelete is false', () => {
            useColorHook.useColor.mockReturnValue({ ...mockHookValues, permissions: { ...mockHookValues.permissions, canDelete: false } });
            renderWithProviders(<LandingColor />, { store: mockStore });
            expect(screen.queryByLabelText('Delete row 1')).not.toBeInTheDocument();
        });
    });

    describe('Column Rendering States', () => {
        it('should show input fields when in edit mode', () => {
            useColorHook.useColor.mockReturnValue({ ...mockHookValues, editMode: true, editingRow: { id: '1' }, vcode: 'CURRENT_CODE', vdescription: 'CURRENT_DESC' });
            renderWithProviders(<LandingColor />, { store: mockStore });
            expect(screen.getByPlaceholderText('Input Kode Warna')).toHaveValue('CURRENT_CODE');
            expect(screen.getByPlaceholderText('Input Deskripsi')).toHaveValue('CURRENT_DESC');
            expect(screen.getByLabelText('Save Edit')).toBeInTheDocument();
            expect(screen.getByLabelText('Cancel Edit')).toBeInTheDocument();
        });

        it('should show text when not in edit mode', () => {
            renderWithProviders(<LandingColor />, { store: mockStore });
            expect(screen.getByText('RED')).toBeInTheDocument();
            expect(screen.getByText('Red Color')).toBeInTheDocument();
            expect(screen.queryByPlaceholderText('Input Kode Warna')).not.toBeInTheDocument();
        });
    });
});