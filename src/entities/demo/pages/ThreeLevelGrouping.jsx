import React, { useEffect, useState } from 'react';
import Header from '../../../shared/components/Header';
import DataTableAdd from '../../../shared/components/table/DataTableAdd';
import { useRevoAppContext } from '@revoapp/revoapp';
import { Message } from 'primereact/message';
import { Button } from 'primereact/button';
import { Panel } from 'primereact/panel';

// --- PERBAIKAN 1: Modifikasi Custom Hook ---
// Hook sekarang menerima `showRevoAppToast` sebagai argumen, bukan memanggilnya sendiri.
const useMockTableData = (initialMockData, showRevoAppToast) => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [lazyState, setLazyState] = useState({
        first: 0,
        rows: 5,
        page: 1,
        sortField: null,
        sortOrder: null,
        filters: {}
    });
    const [totalRecords, setTotalRecords] = useState(0);

    // useEffect untuk simulasi data fetching
    useEffect(() => {
        setLoading(true);
        // Tampilkan toast hanya jika fungsi tersedia
        if (showRevoAppToast) {
            showRevoAppToast("info", "Info", "Menggunakan data dummy untuk simulasi, filter dan sorting tidak berfungsi");
        }

        const timer = setTimeout(() => {
            setData(initialMockData);
            setTotalRecords(initialMockData.length);
            setLoading(false);
        }, 500);

        return () => clearTimeout(timer);
        // --- PERBAIKAN 2: Sederhanakan dependency array ---
        // Cukup jalankan efek ini saat `lazyState` berubah.
    }, [lazyState]);

    return { data, loading, lazyState, totalRecords, setLazyState };
};


const ThreeLevelGrouping = () => {
    // Panggil hook RevoApp di komponen utama
    const { showRevoAppToast } = useRevoAppContext();

    const mockData = [
        { id: 1, product: 'Keyboard', salesLastYear: 1500, salesThisYear: 2100, profitsLastYear: 600, profitsThisYear: 850 },
        { id: 2, product: 'Mouse', salesLastYear: 1800, salesThisYear: 2400, profitsLastYear: 750, profitsThisYear: 980 },
        { id: 3, product: 'Monitor', salesLastYear: 800, salesThisYear: 1100, profitsLastYear: 300, profitsThisYear: 450 }
    ];

    // --- PERBAIKAN 3: Berikan `showRevoAppToast` ke dalam hook ---
    const { data, loading, lazyState, totalRecords, setLazyState } = useMockTableData(mockData, showRevoAppToast);

    const columns = [
        { field: 'product', header: 'Product', sortable: true, filter: true },
        { field: 'salesLastYear', header: 'Last Year', sortable: true, filter: true, group: 'Sale Rate', subGroup: 'Sales' },
        { field: 'salesThisYear', header: 'This Year', sortable: true, filter: true, group: 'Sale Rate', subGroup: 'Sales' },
        { field: 'profitsLastYear', header: 'Last Year', sortable: true, filter: true, group: 'Sale Rate', subGroup: 'Profits' },
        { field: 'profitsThisYear', header: 'This Year', sortable: true, filter: true, group: 'Sale Rate', subGroup: 'Profits' }
    ];

    const customHeaderButtons = (
        <Button
            label="Edit"
            icon="pi pi-pencil"
            severity="success"
            onClick={() => showRevoAppToast("info", "Edit", "Edit diklik")}
        />
    );

    return (
        <>
            <Header title="Contoh: 3-Level Grouping (Refactored & Fixed)" showNewButton={false} showSearch={false} showFilter={false} showExportButton={false} />

            <Panel header="Sales and Profits Data" toggleable>
                <Message
                    severity="info"
                    text="Trade-off: Fitur header grouping ini memiliki batasan, yaitu fungsionalitas untuk mengubah urutan kolom (drag-and-drop) tidak dapat digunakan."
                    className="mb-3 w-full"
                />

                <DataTableAdd
                    value={data}
                    columns={columns}
                    loading={loading}
                    lazyState={lazyState}
                    totalRecords={totalRecords}
                    onPage={(e) => setLazyState(prev => ({ ...prev, first: e.first, rows: e.rows }))}
                    onSort={(e) => setLazyState(prev => ({ ...prev, sortField: e.sortField, sortOrder: e.sortOrder === 1 ? 'asc' : 'desc' }))}
                    onFilter={(e) => setLazyState(prev => ({ ...prev, filters: e.filters }))}
                    useHeaderGrouping={true}
                    selectedItems={[]}
                    setSelectedItems={() => {}}
                    canCreate={false}
                    canDelete={false}
                    showSelection={false}
                    additionalButton={customHeaderButtons}
                />
            </Panel>
        </>
    );
};

export default ThreeLevelGrouping;