import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import HeaderNew from '../../../src/shared/components/HeaderNew';

// Mocking ConfirmToast yang lebih lengkap dengan tombol Close untuk onHide
jest.mock('../../../src/shared/components/ConfirmToast', () => {
    // eslint-disable-next-line react/prop-types
    return ({ onAccept, onReject, onHide, showConfirm, subheadlineText }) => {
        if (!showConfirm) return null;
        return (
            <div>
                <h1>{subheadlineText}</h1>
                <button onClick={onAccept}>Yes, confirm</button>
                <button onClick={onReject}>No, reject</button>
                {/* Tambahkan elemen untuk mentrigger onHide */}
                <button onClick={onHide}>Close via Hide</button>
            </div>
        );
    };
});

describe('HeaderNew Component', () => {
    // ... (semua 11 tes yang sudah lolos tetap di sini)
    it('renders the title correctly', () => {
        render(<HeaderNew title="Create New Data" />);
        expect(screen.getByText(/Create New Data/i)).toBeInTheDocument();
    });

    it('calls onSave when the save button is clicked', () => {
        const handleSaveMock = jest.fn();
        render(<HeaderNew title="Test" onSave={handleSaveMock} />);
        fireEvent.click(screen.getByRole('button', { name: /Save/i }));
        expect(handleSaveMock).toHaveBeenCalledTimes(1);
    });

    it('should NOT render the save button if showSave is false', () => {
        render(<HeaderNew title="Test" showSave={false} />);
        expect(screen.queryByRole('button', { name: /Save/i })).not.toBeInTheDocument();
    });

    it('should NOT render the cancel button if showCancel is false', () => {
        render(<HeaderNew title="Test" showCancel={false} />);
        expect(screen.queryByRole('button', { name: /Cancel/i })).not.toBeInTheDocument();
    });

    it('should display a custom saveLabel when provided', () => {
        render(<HeaderNew title="Test" saveLabel="Update" />);
        expect(screen.getByRole('button', { name: /Update/i })).toBeInTheDocument();
    });

    it('should disable all buttons when loading is true', () => {
        render(<HeaderNew title="Test" loading={true} />);
        expect(screen.getByRole('button', { name: /Save/i })).toBeDisabled();
        expect(screen.getByRole('button', { name: /Cancel/i })).toBeDisabled();
        expect(screen.getByTestId('back-button')).toBeDisabled();
    });

    it('calls onCancel directly when back button is clicked and cancelToast is false', () => {
        const handleCancelMock = jest.fn();
        render(<HeaderNew title="Test" onCancel={handleCancelMock} cancelToast={false} />);
        fireEvent.click(screen.getByTestId('back-button'));
        expect(handleCancelMock).toHaveBeenCalledTimes(1);
    });

    it('calls onClick for the main export button when clicked', () => {
        const handleClickMock = jest.fn();
        render(<HeaderNew title="Test" showExport={true} onClick={handleClickMock} />);
        fireEvent.click(screen.getByRole('button', { name: /Export/i }));
        expect(handleClickMock).toHaveBeenCalledTimes(1);
    });

    it('calls the correct command when an export dropdown item is clicked', async () => {
        const handleCsvExport = jest.fn();
        const exportItems = [{ label: 'Export to CSV', command: handleCsvExport }];
        render(<HeaderNew title="Test" showExport={true} exportItems={exportItems} />);
        const splitButtonContainer = screen.getByRole('button', { name: /Export/i }).parentElement;
        const dropdownTrigger = splitButtonContainer.querySelector('.p-splitbutton-menubutton');
        fireEvent.click(dropdownTrigger);
        const csvMenuItem = await screen.findByText('Export to CSV');
        fireEvent.click(csvMenuItem);
        expect(handleCsvExport).toHaveBeenCalledTimes(1);
    });

    describe('when cancel confirmation toast is shown', () => {
        it('should call onCancel when "Yes, confirm" is clicked', () => {
            const onCancelMock = jest.fn();
            render(<HeaderNew title="Test" onCancel={onCancelMock} cancelToast={true} />);
            fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
            fireEvent.click(screen.getByRole('button', { name: 'Yes, confirm' }));
            expect(onCancelMock).toHaveBeenCalledTimes(1);
        });

        it('should hide the toast when "No, reject" is clicked', () => {
            const onCancelMock = jest.fn();
            render(<HeaderNew title="Test" onCancel={onCancelMock} cancelToast={true} />);
            fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
            expect(screen.getByText('Apakah Anda yakin ingin kembali?')).toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: 'No, reject' }));
            expect(onCancelMock).not.toHaveBeenCalled();
            expect(screen.queryByText('Apakah Anda yakin ingin kembali?')).not.toBeInTheDocument();
        });

        // ===================================
        // TES BARU UNTUK onHide
        // ===================================
        it('should hide the toast when the hide action is triggered', () => {
            const onCancelMock = jest.fn();
            render(<HeaderNew title="Test" onCancel={onCancelMock} cancelToast={true} />);

            // Tampilkan dialog
            fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
            expect(screen.getByText('Apakah Anda yakin ingin kembali?')).toBeInTheDocument();

            // Klik tombol "Close via Hide" yang kita tambahkan di mock
            fireEvent.click(screen.getByRole('button', { name: 'Close via Hide' }));

            // Pastikan onCancel TIDAK dipanggil, karena ini bukan reject/accept
            expect(onCancelMock).not.toHaveBeenCalled();
            // Pastikan dialognya hilang, yang membuktikan setShowCancelConfirm(false) terpanggil dari onHide
            expect(screen.queryByText('Apakah Anda yakin ingin kembali?')).not.toBeInTheDocument();
        });

        it('should show the toast when the back button is clicked', () => {
            const onCancelMock = jest.fn();
            render(<HeaderNew title="Test" onCancel={onCancelMock} cancelToast={true} />);

            // Klik tombol panah kembali (bukan tombol teks "Cancel")
            fireEvent.click(screen.getByTestId('back-button'));

            // Pastikan dialog konfirmasi muncul
            expect(screen.getByText('Apakah Anda yakin ingin kembali?')).toBeInTheDocument();
        });
    });
});