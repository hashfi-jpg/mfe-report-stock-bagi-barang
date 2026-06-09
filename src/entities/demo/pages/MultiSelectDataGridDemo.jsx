import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Card } from 'primereact/card';
import { Button } from 'primereact/button';

// 1. Asumsi path ke komponen dan redux slices. Sesuaikan dengan struktur proyek Anda.
import DataGridMultiSelectLazy from '../../../shared/components/MultiSelectDataGrid';
import { getDataAll as getDivisions } from '../../../entities/division/redux/division.thunks';
import { setLazyState as setColorLazyState } from '../../../entities/color/redux/color.reducer';
import { getData as getColors } from '../../../entities/color/redux/color.thunks';

const MultiSelectDataGridDemo = () => {
    const dispatch = useDispatch();

    // 2. State lokal di dalam komponen demo untuk menampung data yang dipilih
    const [selectedDivisions, setSelectedDivisions] = useState([]);
    const [selectedColors, setSelectedColors] = useState([]);

    // --- NON-LAZY SETUP (untuk Division) ---
    // Ambil data 'items' dari division slice. Ini tetap diperlukan untuk mode non-lazy.
    const { items: divisionItems } = useSelector((state) => state.division);


    // --- PERBAIKAN: PUSATKAN PENGAMBILAN DATA AWAL ---
    // useEffect ini sekarang bertanggung jawab untuk memuat data awal untuk KEDUA komponen
    // saat komponen demo pertama kali dimuat. Ini memastikan data tersedia.
    useEffect(() => {
        // Dispatch untuk memuat halaman pertama data Division
        dispatch(getDivisions());
    }, [dispatch]); // Dependency [dispatch] memastikan ini hanya berjalan sekali saat mount.


    // --- SUBMIT HANDLER ---
    const handleSubmit = () => {
        const payload = {
            selectedDivisions, // Array of division objects
            selectedColors // Array of color objects
        };
        console.log('DATA YANG DI-SUBMIT:', payload);
        alert('Data berhasil di-submit! Periksa console log untuk melihat hasilnya.');
    };

    return (
        <Card title="Demo Multi-Select Data Grid (Hybrid)">
            <div className="p-fluid formgrid grid">

                {/* CONTOH 1: NON-LAZY MODE */}
                <div className="field col-12 md:col-6">
                    <label htmlFor="division-select" className="font-bold block mb-2">Pilih Divisi (Mode Non-Lazy)</label>
                    <DataGridMultiSelectLazy
                        // --- Props untuk mode "Dumb" / Non-Lazy ---
                        // dataDummy sekarang akan diisi setelah useEffect di atas berhasil
                        dataDummy={divisionItems}
                        totalRecords={divisionItems.length}

                        // --- Props Umum ---
                        columns={[
                            { field: 'kode', header: 'Kode Divisi', filter: true, style: {width: '40%'} },
                            { field: 'nama', header: 'Nama Divisi', filter: true }
                        ]}
                        valueLabel="nama"
                        placeholder="Pilih satu atau lebih divisi..."
                        selectedData={selectedDivisions}
                        setSelectedData={setSelectedDivisions}
                    />
                </div>

                {/* CONTOH 2: LAZY MODE */}
                <div className="field col-12 md:col-6">
                    <label htmlFor="color-select" className="font-bold block mb-2">Pilih Warna (Mode Lazy)</label>
                    <DataGridMultiSelectLazy
                        // --- Props untuk mode "Smart" / Lazy (Tidak ada yang berubah di sini) ---
                        // Komponen ini akan menampilkan data yang sudah diambil oleh useEffect di atas,
                        // dan akan mengambil halaman selanjutnya saat di-interaksikan.
                        reduxSelector={(state) => state.color}
                        fetchDataAction={getColors}
                        setLazyStateAction={setColorLazyState}

                        // --- Props Umum ---
                        columns={[
                            { field: 'vcode', header: 'Kode Warna', filter: true, sortable: true, style: {width: '40%'} },
                            { field: 'vdescription', header: 'Deskripsi Warna', filter: true, sortable: true }
                        ]}
                        valueLabel="vdescription"
                        placeholder="Cari dan pilih satu atau lebih warna..."
                        selectedData={selectedColors}
                        setSelectedData={setSelectedColors}
                    />
                </div>

                {/* Tombol Submit */}
                <div className="col-12 mt-4">
                    <Button label="Submit Pilihan" icon="pi pi-check" onClick={handleSubmit} />
                </div>
            </div>
        </Card>
    );
}

export default MultiSelectDataGridDemo;