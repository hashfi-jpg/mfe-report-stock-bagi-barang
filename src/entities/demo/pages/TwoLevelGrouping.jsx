import React, { useEffect, useState } from 'react';
import Header from '../../../shared/components/Header';
import DataTableAdd from '../../../shared/components/table/DataTableAdd';
import { Button } from 'primereact/button';
import { useRevoAppContext } from '@revoapp/revoapp';
import { Message } from 'primereact/message';

const TwoLevelGrouping = () => {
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

    const { showRevoAppToast } = useRevoAppContext();

    const columns = [
        {
            field: 'actions',
            header: 'ACTION',
            body: () => (
                <div className="flex gap-2">
                    <Button icon="pi pi-pencil" severity="primary" rounded text />
                    <Button icon="pi pi-trash" severity="primary" rounded text />
                </div>
            )
        },
        {
            field: 'idAhm',
            header: 'ID AHM',
            filter: true,
            sortable: true,
            group: 'REGULER'
        },
        {
            field: 'gejala',
            header: 'GEJALA',
            filter: true,
            sortable: true,
            group: 'REGULER'
        }
    ];

    const mockData = [
        { id: 1, idAhm: 'AHM001', gejala: 'Mesin bergetar' },
        { id: 2, idAhm: 'AHM002', gejala: 'Lampu indikator menyala' },
        { id: 3, idAhm: 'AHM003', gejala: 'Suara aneh dari knalpot' }
    ];

    useEffect(() => {
        setLoading(true);
        showRevoAppToast("info", "Info", "Menggunakan data dummy untuk simulasi, filter dan sorting tidak berfungsi");
        setTimeout(() => {
            setData(mockData);
            setTotalRecords(mockData.length);
            setLoading(false);
        }, 500);
    }, [lazyState]);

    return (
        <>
            <Header title="Contoh: 2-Level Grouping" showNewButton={false} showSearch={false} showFilter={false} showExportButton={false} />
            <div className="card">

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
                    onPage={(e) => setLazyState({ ...lazyState, first: e.first, rows: e.rows })}
                    onSort={(e) => setLazyState({ ...lazyState, sortField: e.sortField, sortOrder: e.sortOrder === 1 ? 'asc' : 'desc' })}
                    onFilter={(e) => setLazyState({ ...lazyState, filters: e.filters })}
                    useHeaderGrouping={true}
                    selectedItems={[]}
                    setSelectedItems={() => {}}
                    canCreate={false}
                />
            </div>
        </>
    );
};

export default TwoLevelGrouping;