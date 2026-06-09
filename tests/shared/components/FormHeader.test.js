import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import FormHeader from '../../../src/shared/components/FormHeader';

describe('FormHeader Component', () => {
    // Siapkan mock functions untuk semua props
    const mockOnBack = jest.fn();
    const mockOnSave = jest.fn();
    const mockOnCancel = jest.fn();
    const mockOnEdit = jest.fn();
    const mockOnDelete = jest.fn();

    beforeEach(() => {
        // Hapus history mock sebelum setiap tes
        jest.clearAllMocks();
    });

    it('renders the title', () => {
        render(<FormHeader title="Test Form" mode="create" onSave={mockOnSave} onBack={mockOnBack} onEdit={mockOnEdit} onDelete={mockOnDelete} onCancel={mockOnCancel} />);
        expect(screen.getByText('Test Form')).toBeInTheDocument();
    });

    it('calls onBack when back button is clicked', () => {
        render(<FormHeader title="Test Form" mode="create" onSave={mockOnSave} onBack={mockOnBack} onEdit={mockOnEdit} onDelete={mockOnDelete} onCancel={mockOnCancel} />);
        fireEvent.click(screen.getByLabelText('Back')); // Asumsi tombol kembali punya aria-label 'Back'
        expect(mockOnBack).toHaveBeenCalledTimes(1);
    });

    describe('in create/edit mode', () => {
        it('renders Save and Cancel buttons', () => {
            render(<FormHeader title="Create Mode" mode="create" onSave={mockOnSave} onBack={mockOnBack} onEdit={mockOnEdit} onDelete={mockOnDelete} onCancel={mockOnCancel} />);
            expect(screen.getByRole('button', { name: /Save/i })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Cancel/i })).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /Edit/i })).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /Delete/i })).not.toBeInTheDocument();
        });

        it('calls onSave when Save button is clicked', () => {
            render(<FormHeader title="Create Mode" mode="create" onSave={mockOnSave} onBack={mockOnBack} onEdit={mockOnEdit} onDelete={mockOnDelete} onCancel={mockOnCancel} />);
            fireEvent.click(screen.getByRole('button', { name: /Save/i }));
            expect(mockOnSave).toHaveBeenCalledTimes(1);
        });

        it('calls onCancel when Cancel button is clicked', () => {
            render(<FormHeader title="Create Mode" mode="create" onSave={mockOnSave} onBack={mockOnBack} onEdit={mockOnEdit} onDelete={mockOnDelete} onCancel={mockOnCancel} />);
            fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
            expect(mockOnCancel).toHaveBeenCalledTimes(1);
        });

        it('disables the Save button when loading', () => {
            render(<FormHeader title="Test" mode="edit" loadingSubmit={true} onSave={mockOnSave} onBack={mockOnBack} onEdit={mockOnEdit} onDelete={mockOnDelete} onCancel={mockOnCancel} />);
            // Periksa apakah tombolnya dinonaktifkan (disabled)
            expect(screen.getByRole('button', { name: /Save/i })).toBeDisabled();
        });
    });

    describe('in view mode', () => {
        it('renders Edit and Delete buttons', () => {
            render(<FormHeader title="View Mode" mode="view" onSave={mockOnSave} onBack={mockOnBack} onEdit={mockOnEdit} onDelete={mockOnDelete} onCancel={mockOnCancel} />);
            expect(screen.getByRole('button', { name: /Edit/i })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Delete/i })).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /Save/i })).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /Cancel/i })).not.toBeInTheDocument();
        });

        it('calls onEdit when Edit button is clicked', () => {
            render(<FormHeader title="View Mode" mode="view" onSave={mockOnSave} onBack={mockOnBack} onEdit={mockOnEdit} onDelete={mockOnDelete} onCancel={mockOnCancel} />);
            fireEvent.click(screen.getByRole('button', { name: /Edit/i }));
            expect(mockOnEdit).toHaveBeenCalledTimes(1);
        });

        it('calls onDelete when Delete button is clicked', () => {
            render(<FormHeader title="View Mode" mode="view" onSave={mockOnSave} onBack={mockOnBack} onEdit={mockOnEdit} onDelete={mockOnDelete} onCancel={mockOnCancel} />);
            fireEvent.click(screen.getByRole('button', { name: /Delete/i }));
            expect(mockOnDelete).toHaveBeenCalledTimes(1);
        });

        it('disables the Delete button when loading', () => {
            render(<FormHeader title="Test" mode="view" loadingDelete={true} onSave={mockOnSave} onBack={mockOnBack} onEdit={mockOnEdit} onDelete={mockOnDelete} onCancel={mockOnCancel} />);
            // Periksa apakah tombolnya dinonaktifkan (disabled)
            expect(screen.getByRole('button', { name: /Delete/i })).toBeDisabled();
        });
    });
});