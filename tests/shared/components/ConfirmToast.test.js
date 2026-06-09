import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ConfirmToast from '../../../src/shared/components/ConfirmToast';

// Mocking PrimeReact components that are used inside ConfirmToast
jest.mock('primereact/confirmdialog', () => ({
    ConfirmDialog: (props) => {
        if (!props.visible) return null;
        // Simulate the headless content rendering
        return <div data-testid="confirm-dialog">{props.content(props)}</div>;
    }
}));

jest.mock('primereact/button', () => ({
    Button: ({ label, icon, onClick, ...rest }) => (
        <button
            onClick={onClick}
            data-label={label}
            data-icon={icon}
            {...rest}
        >
            {label || icon}
        </button>
    )
}));

describe('ConfirmToast Component', () => {
    // Siapkan mock functions untuk props
    const onAcceptMock = jest.fn();
    const onRejectMock = jest.fn();
    const onHideMock = jest.fn();

    beforeEach(() => {
        // Hapus history mock sebelum setiap tes
        jest.clearAllMocks();
    });

    it('tidak merender apapun ketika showConfirm adalah false', () => {
        render(<ConfirmToast showConfirm={false} />);
        // Dialog tidak seharusnya ada di dalam DOM
        expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument();
    });

    it('merender dialog ketika showConfirm adalah true', () => {
        render(<ConfirmToast showConfirm={true} />);
        expect(screen.getByTestId('confirm-dialog')).toBeInTheDocument();
    });

    it('menampilkan headlineText dan subheadlineText yang sesuai', () => {
        const headline = 'Konfirmasi Aksi';
        const subheadline = 'Apakah Anda yakin?';
        render(<ConfirmToast showConfirm={true} headlineText={headline} subheadlineText={subheadline} />);
        expect(screen.getByText(headline)).toBeInTheDocument();
        expect(screen.getByText(subheadline)).toBeInTheDocument();
    });

    it('memanggil onAccept ketika tombol "Yes" diklik', async () => {
        // Skenario sukses
        onAcceptMock.mockResolvedValue();

        render(<ConfirmToast showConfirm={true} onAccept={onAcceptMock} onHide={onHideMock} />);
        const yesButton = screen.getByRole('button', { name: 'Yes' });
        fireEvent.click(yesButton);

        // Tunggu promise onAccept selesai
        await expect(onAcceptMock).toHaveBeenCalledTimes(1);

        // Tunggu onHide dipanggil setelah delay
        await new Promise(resolve => setTimeout(resolve, 1100)); // Sedikit lebih lama dari timeout di komponen
        expect(onHideMock).toHaveBeenCalledTimes(1);
    });

    it('memanggil onReject ketika tombol "No" diklik', () => {
        render(<ConfirmToast showConfirm={true} onReject={onRejectMock} onHide={onHideMock} />);
        fireEvent.click(screen.getByRole('button', { name: 'No' }));

        expect(onRejectMock).toHaveBeenCalledTimes(1);
        expect(onHideMock).toHaveBeenCalledTimes(1);
    });

    it('memanggil onReject dan onHide ketika tombol close (X) diklik', () => {
        render(<ConfirmToast showConfirm={true} onReject={onRejectMock} onHide={onHideMock} />);
        // Tombol close diidentifikasi melalui ikonnya
        fireEvent.click(screen.getByRole('button', { name: 'pi pi-times' }));

        expect(onRejectMock).toHaveBeenCalledTimes(1);
        expect(onHideMock).toHaveBeenCalledTimes(1);
    });

    it('hanya menampilkan tombol "Yes" ketika showNo adalah false', () => {
        render(<ConfirmToast showConfirm={true} showNo={false} />);
        expect(screen.getByRole('button', { name: 'Yes' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'No' })).not.toBeInTheDocument();
    });

    it('hanya menampilkan tombol "No" ketika showYes adalah false', () => {
        render(<ConfirmToast showConfirm={true} showYes={false} />);
        expect(screen.getByRole('button', { name: 'No' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Yes' })).not.toBeInTheDocument();
    });

    it('menangani error pada saat onAccept dieksekusi', async () => {
        const errorMessage = 'Gagal menyimpan data';
        onAcceptMock.mockRejectedValue(new Error(errorMessage));
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        render(<ConfirmToast showConfirm={true} onAccept={onAcceptMock} onHide={onHideMock} />);
        const yesButton = screen.getByRole('button', { name: 'Yes' });
        fireEvent.click(yesButton);

        await expect(onAcceptMock).toHaveBeenCalledTimes(1);

        // Tunggu proses asinkron selesai
        await new Promise(resolve => setTimeout(resolve, 50));

        // Verifikasi bahwa error dicatat di console
        expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining(errorMessage));

        // Penting: Kembalikan implementasi console.error ke semula
        consoleErrorSpy.mockRestore();
    });
});