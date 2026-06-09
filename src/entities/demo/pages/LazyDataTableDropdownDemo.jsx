import React, { useEffect, useState } from 'react';
import Header from '../../../shared/components/Header';
import { Card } from 'primereact/card';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { useDispatch, useSelector } from 'react-redux';

// 1. Import action untuk kedua slice (division dan color)
import { getDataAll as getDivisions } from '../../division/redux/division.thunks';
import { getData as getColors } from '../../color/redux/color.thunks'; // Asumsi path thunks
import {  setLazyState as setColorLazyState } from '../../../entities/color/redux/color.reducer';
import DataGridDropdown from '../../../shared/components/DataGridDropdown';

const LazyDataTableDropdownDemo = () => {
    const dispatch = useDispatch();

    // 2. Buat state terpisah untuk setiap dropdown
    const [namaLaporan, setNamaLaporan] = useState('');
    const [deskripsi, setDeskripsi] = useState('');
    const [divisiTerpilih, setDivisiTerpilih] = useState(null);
    const [warnaTerpilih, setWarnaTerpilih] = useState(null);

    // --- Pengaturan untuk Dropdown Division (Non-Lazy) ---
    // Ambil semua item divisi dari Redux.
    const { items: allDivisions } = useSelector((state) => state.division);

    // 3. useEffect untuk mengambil data awal
    useEffect(() => {
        // Ambil SEMUA data divisi sekali saja untuk mode non-lazy.
        // Asumsi getDivisions() tanpa argumen akan mengambil semua data.
        dispatch(getDivisions());

        // Tidak perlu dispatch untuk color, karena komponen lazy akan melakukannya sendiri.
    }, [dispatch]);


    const handleSubmit = () => {
        // 4. Update handler untuk menampilkan kedua hasil
        console.log({
            namaLaporan,
            deskripsi,
            divisiTerpilih,
            warnaTerpilih
        });
        alert('Data form disubmit, lihat hasilnya di console log.');
    };

    return (
        <div style={{ height: '100vh' }}>
            <Header title="Contoh: Form dengan Dropdown Lazy & Non-Lazy" showNewButton={false} showSearch={false} showFilter={false} showExportButton={false} />

            <Card title="Form Laporan Kerusakan Unit">
                <div className="p-fluid formgrid grid">

                    {/* --- Implementasi Dropdown Division (NON-LAZY) --- */}
                    <div className="field col-12 md:col-6">
                        <label htmlFor="division-dropdown">Pilih Divisi (Non-Lazy)</label>
                        <DataGridDropdown
                            // Mode "Dumb" / Non-Lazy: Cukup berikan data lengkap.
                            // Sorting dan filtering akan bekerja secara otomatis.
                            dataDummy={allDivisions}
                            columns={[
                                { field: 'kode', header: 'KODE DIVISI', filter: true },
                                { field: 'nama', header: 'NAMA DIVISI', filter: true },
                            ]}
                            valueLabel={['kode', 'nama']}
                            selectedData={divisiTerpilih}
                            setSelectedData={setDivisiTerpilih}
                            placeholder="Cari dan pilih Division..."
                            useSingleFilter={true}
                        />
                    </div>

                    {/* --- Implementasi Dropdown Color (LAZY) --- */}
                    <div className="field col-12 md:col-6">
                        <label htmlFor="color-dropdown">Pilih Warna (Lazy)</label>
                        <DataGridDropdown
                            // Mode "Smart" / Lazy: Berikan instruksi Redux.
                            // Komponen akan mengelola data, paginasi, sort, dan filter sendiri.
                            reduxSelector={(state) => state.color}
                            fetchDataAction={getColors}
                            setLazyStateAction={setColorLazyState}
                            columns={[
                                { field: 'vcode', header: 'KODE WARNA', filter: true, sortable: true },
                                { field: 'vdescription', header: 'DESKRIPSI', filter: true, sortable:  true },
                            ]}
                            valueLabel={'vdescription'}
                            selectedData={warnaTerpilih}
                            setSelectedData={setWarnaTerpilih}
                            placeholder="Cari dan pilih Warna..."
                        />
                    </div>

                    <div className="field col-12 md:col-6">
                        <label htmlFor="namaLaporan">Nama Laporan</label>
                        <InputText
                            id="namaLaporan"
                            value={namaLaporan}
                            onChange={(e) => setNamaLaporan(e.target.value)}
                            placeholder="cth: Laporan Kerusakan Vario"
                        />
                    </div>

                    <div className="field col-12 md:col-6">
                        <label htmlFor="deskripsi">Deskripsi Tambahan</label>
                        <InputText
                            id="deskripsi"
                            value={deskripsi}
                            onChange={(e) => setDeskripsi(e.target.value)}
                            placeholder="Deskripsi singkat..."
                        />
                    </div>

                    <div className="col-12 mt-4">
                        <Button label="Submit Laporan" icon="pi pi-check" onClick={handleSubmit} />
                    </div>
                </div>
            </Card>
        </div>
    );
};

export default LazyDataTableDropdownDemo;