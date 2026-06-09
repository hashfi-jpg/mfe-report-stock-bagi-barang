import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import DataTableAdd from '../../../../src/shared/components/table/DataTableAdd';

// Mocking the custom hook and child components
jest.mock('../../../../src/shared/hooks/useDataTableAdd', () => ({
    useDataTableAdd: jest.fn(),
    getSortOrder: jest.fn(),
}));

jest.mock('primereact/datatable', () => ({ DataTable: (props) => <div data-testid="datatable">{props.header}</div> }));
jest.mock('primereact/column', () => ({ Column: () => <div /> }));

// FIX: Import React inside the mock factory to scope it correctly
jest.mock('primereact/overlaypanel', () => {
    const mockReact = require('react');
    return {
        OverlayPanel: mockReact.forwardRef((props, ref) => <div ref={ref} data-testid="overlaypanel">{props.children}</div>)
    };
});


describe('DataTableAdd Component', () => {
    const mockUseDataTableAdd = require('../../../../src/shared/hooks/useDataTableAdd').useDataTableAdd;
    const mockColumns = [{ field: 'name', header: 'Name' }];
    const mockData = [{ id: 1, name: 'Test Item' }];

    beforeEach(() => {
        // Reset mocks before each test
        mockUseDataTableAdd.mockReturnValue({
            op: { current: { toggle: jest.fn() } },
            visibleColumns: mockColumns.map(c => ({...c, visible: true})),
            isDisabled: false,
            displayData: mockData,
            filters: {},
            setFilters: jest.fn(),
            handleColReorder: jest.fn(),
            handleAdd: jest.fn(),
            toggleColumnVisibility: jest.fn(),
            toggleAllColumns: jest.fn(),
            headerGroup: null,
            paginationTemplate: {}
        });
    });

    it('renders the title correctly', () => {
        render(<DataTableAdd title="Test Table" columns={mockColumns} value={mockData} />);
        expect(screen.getByText('Test Table')).toBeInTheDocument();
    });

    it('renders the Add button when canCreate is true', () => {
        render(<DataTableAdd title="Test" columns={mockColumns} value={mockData} canCreate={true} />);
        expect(screen.getByRole('button', { name: /Add/i })).toBeInTheDocument();
    });

    it('does not render the Add button when canCreate is false', () => {
        render(<DataTableAdd title="Test" columns={mockColumns} value={mockData} canCreate={false} />);
        expect(screen.queryByRole('button', { name: /Add/i })).not.toBeInTheDocument();
    });

    it('renders the Delete button when canDelete and showSelection are true and items are selected', () => {
        render(<DataTableAdd title="Test" columns={mockColumns} value={mockData} canDelete={true} showSelection={true} selectedItems={[{id: 1}]}/>);
        expect(screen.getByRole('button', { name: /Delete/i })).toBeInTheDocument();
    });

    it('disables delete button when no items are selected', () => {
        render(<DataTableAdd title="Test" columns={mockColumns} value={mockData} canDelete={true} showSelection={true} selectedItems={[]}/>);
        expect(screen.getByRole('button', { name: /Delete/i })).toBeDisabled();
    });

    it('calls handleAdd from hook when Add button is clicked', () => {
        const handleAddMock = jest.fn();
        // Override the return value for this specific test
        mockUseDataTableAdd.mockReturnValueOnce({
            ...mockUseDataTableAdd.mock.results[0].value, // a bit complex, gets the default mock value
            handleAdd: handleAddMock,
        });
        render(<DataTableAdd title="Test" columns={mockColumns} value={mockData} canCreate={true} />);
        fireEvent.click(screen.getByRole('button', { name: /Add/i }));
        expect(handleAddMock).toHaveBeenCalledTimes(1);
    });

    it('calls onDeleteSelected when Delete button is clicked', () => {
        const handleDeleteMock = jest.fn();
        render(<DataTableAdd title="Test" columns={mockColumns} value={mockData} canDelete={true} showSelection={true} selectedItems={[{id: 1}]} onDeleteSelected={handleDeleteMock} />);
        fireEvent.click(screen.getByRole('button', { name: /Delete/i }));
        expect(handleDeleteMock).toHaveBeenCalledTimes(1);
    });
});