import React, { useState } from 'react';
import Header from '../../../shared/components/Header';
import { useRevoAppContext } from '@revoapp/revoapp';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Tag } from 'primereact/tag';

const ConfirmDialogDemo = () => {
    const { showRevoConfirmDialog, showRevoAppToast } = useRevoAppContext();

    const initialItems = [
        { id: 1, name: 'Laporan Penjualan Januari', category: 'Laporan' },
        { id: 2, name: 'Rencana Marketing Q3', category: 'Perencanaan' },
        { id: 3, name: 'Notulensi Rapat Proyek', category: 'Dokumen' }
    ];
    const [items, setItems] = useState(initialItems);

    // --- PERBAIKAN 1: Ekstrak logika inti penghapusan ke fungsi terpisah ---
    // Fungsi ini hanya memiliki 3 level kedalaman (performDelete -> setItems -> filter)
    const performDelete = (itemToDelete) => {
        setItems((prevItems) => prevItems.filter(item => item.id !== itemToDelete.id));
        showRevoAppToast('success', 'Berhasil', `Item "${itemToDelete.name}" telah dihapus.`);
    };

    // --- PERBAIKAN 2: Sederhanakan fungsi event handler ---
    // Fungsi ini sekarang hanya bertugas memanggil dialog konfirmasi.
    const handleDeleteClick = (itemToDelete) => {
        // Fungsi callback untuk dialog sekarang menjadi lebih sederhana,
        // hanya memanggil `performDelete` dengan item yang sesuai.
        // Kedalamannya sekarang hanya 3 level.
        showRevoConfirmDialog(
            'Konfirmasi Hapus',
            `Apakah Anda yakin ingin menghapus "${itemToDelete.name}"?`,
            () => performDelete(itemToDelete) // Fungsi ini dipanggil saat "Yes" diklik
        );
    };

    return (
        <>
            <Header title="Contoh: Dialog Konfirmasi" showNewButton={false} showSearch={false} showFilter={false} showExportButton={false} />

            <Card>
                <h3 className="font-bold">Daftar Dokumen</h3>
                <p>Klik ikon tong sampah untuk menghapus item dan memunculkan dialog konfirmasi.</p>
                <div className="flex flex-column gap-3 mt-4">
                    {items.map((item) => (
                        <div
                            key={item.id}
                            className="flex justify-content-between align-items-center p-3 border-1 border-gray-200 border-round"
                        >
                            <div>
                                <div className="font-bold">{item.name}</div>
                                <Tag value={item.category} className="mt-1"></Tag>
                            </div>
                            <Button
                                icon="pi pi-trash"
                                severity="danger"
                                rounded
                                text
                                onClick={() => handleDeleteClick(item)}
                                tooltip="Hapus item"
                                tooltipOptions={{ position: 'top' }}
                            />
                        </div>
                    ))}
                    {items.length === 0 && <p className="text-center text-gray-500">Semua item telah dihapus.</p>}
                </div>
            </Card>
        </>
    );
};

export default ConfirmDialogDemo;