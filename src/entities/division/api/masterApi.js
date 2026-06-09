// Helper untuk format tanggal YYYY:MM:DD HH:mm:ss
const formatCreatedAt = (date) => {
    const d = new Date(date);
    const pad = (n) => String(n).padStart(2, '0');
    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const HH = pad(d.getHours());
    const MM = pad(d.getMinutes());
    const ss = pad(d.getSeconds());
    return `${yyyy}:${mm}:${dd} ${HH}:${MM}:${ss}`;
};

// --- Data Dummy untuk Divisi ---
const DIVISIONS = Array.from({ length: 15 }, (_, i) => ({
    id: `div-${i + 1}`,
    rowVersion: 'v1',
    kode: `D${String(i + 1).padStart(3, '0')}`,
    nama: `Divisi ${['Marketing', 'IT', 'Human Resources', 'Finance', 'Operations'][i % 5]} #${Math.floor(i / 5) + 1}`,
    deskripsi: 'Deskripsi default untuk divisi.',
    kepalaDivisi: `Kepala ${['Marketing', 'IT', 'HR', 'Finance', 'Ops'][i % 5]}`,
    lokasiKantor: `Gedung ${['A', 'B', 'C'][i % 3]}, Lantai ${(i % 5) + 1}`,
    status: i % 7 === 0 ? 'Tidak Aktif' : 'Aktif',
    tanggalDidirikan: new Date(2020 - Math.floor(i / 5), i % 12, (i % 28) + 1).toISOString().split('T')[0],
    createdAt: formatCreatedAt(new Date(2023, i % 12, (i % 28) + 1, 8 + (i % 8), i * 2, 0))
}));

// --- Data Dummy untuk Pegawai ---
const PEGAWAI = Array.from({ length: 55 }, (_, i) => ({
    id: `peg-${i + 1}`,
    rowVersion: 'v1',
    idDivisi: `div-${(i % 15) + 1}`,
    namaLengkap: `Pegawai ${i + 1}`,
    jabatan: ['Staff', 'Senior Staff', 'Manager', 'Supervisor'][i % 4],
    email: `pegawai.${i + 1}@example.com`,
    tanggalMasuk: new Date(2023 - Math.floor(i / 5), i % 12, (i % 28) + 1).toISOString().split('T')[0],
    createdAt: formatCreatedAt(new Date(2023, i % 12, (i % 28) + 1, 9, 30, i))
}));

// --- Data Dummy untuk Kantor ---
const KANTOR = [];
DIVISIONS.forEach((divisi, idx) => {
    const jumlahKantor = (divisi.id.charCodeAt(4) % 3) + 2;
    for (let i = 0; i < jumlahKantor; i++) {
        KANTOR.push({
            id: `kan-${divisi.id}-${i + 1}`,
            rowVersion: 'v1',
            idDivisi: divisi.id,
            namaKantor: `${i === 0 ? 'Kantor Pusat' : 'Kantor Cabang'} ${divisi.nama}`,
            alamat: `Jalan Dummy No. ${i + 1}, Kota ABC`,
            nomorTelepon: `021-555-${String(i + 1).padStart(4, '0')}`,
            isPrimary: i === 0,
            createdAt: formatCreatedAt(new Date(2023, idx % 12, i + 1, 10, i * 5, 0))
        });
    }
});

/**
 * ==================================
 * API untuk Master Division
 * ==================================
 */
const createDivisionApi = () => ({
    getAllDivision: async () => {
        await new Promise((r) => setTimeout(r, 300));
        return {
            result: [...DIVISIONS]
        };
    },
    getAll: async (params) => {
        await new Promise((r) => setTimeout(r, 300));
        let items = [...DIVISIONS];

        if (params.filters) {
            console.log('DEBUG FILTERS DIVISION: ', params.filters);
            Object.entries(params.filters).forEach(([key, filter]) => {
                if (filter.value !== null && filter.value !== undefined) {
                    items = items.filter((item) => {
                        const itemValue = String(item[key] ?? '').toLowerCase();

                        // --- 1. LOGIC ONE-OF (IN & EXCLUDE) ---
                        // Mengcover 'Is one of' dan 'Is not one of'
                        if (filter.matchMode === 'in' || filter.matchMode === 'exclude') {
                            let filterValues = [];

                            // Normalisasi input menjadi array
                            if (Array.isArray(filter.value)) {
                                filterValues = filter.value;
                            } else if (typeof filter.value === 'string') {
                                filterValues = filter.value.trim() === '' ? [] : [filter.value];
                            } else {
                                filterValues = [filter.value];
                            }

                            // Konversi semua ke lowercase untuk pencarian case-insensitive
                            const normalizedFilterValues = filterValues.map((v) => String(v).toLowerCase());

                            // Jika filter kosong, tampilkan semua (return true)
                            if (normalizedFilterValues.length === 0) return true;

                            const isFound = normalizedFilterValues.includes(itemValue);

                            if (filter.matchMode === 'in') {
                                return isFound; // Tampilkan jika ADA di list
                            } else {
                                return !isFound; // Tampilkan jika TIDAK ADA di list (Exclude)
                            }
                        }

                        // --- LOGIC FILTER DATE RANGE / BETWEEN ---
                        if (filter.matchMode === 'dateRange' || filter.matchMode === 'between') {
                            const [start, end] = filter.value || [null, null];
                            if (!start && !end) return true;

                            // Normalisasi format tanggal dummy
                            const normalizedDateStr = itemValue.replace(':', '-').replace(':', '-');
                            const itemDate = new Date(normalizedDateStr);

                            if (start && end) {
                                return itemDate >= start && itemDate <= end;
                            } else if (start) {
                                return itemDate >= start;
                            } else if (end) {
                                return itemDate <= end;
                            }
                            return true;
                        }

                        // Logic string standar
                        if (filter.value === '') return true;

                        const filterValue = String(filter.value).toLowerCase();
                        switch (filter.matchMode) {
                            case 'contains':
                                return itemValue.includes(filterValue);
                            case 'notContains':
                                return !itemValue.includes(filterValue);
                            case 'equals':
                                return itemValue === filterValue;
                            case 'notEquals':
                                return itemValue !== filterValue;
                            case 'startsWith':
                                return itemValue.startsWith(filterValue);
                            case 'endsWith':
                                return itemValue.endsWith(filterValue);
                            default:
                                return true;
                        }
                    });
                }
            });
        }

        if (params.sortField) {
            items.sort((a, b) => {
                const valA = a[params.sortField];
                const valB = b[params.sortField];
                if (valA < valB) return params.sortOrder === 'asc' ? -1 : 1;
                if (valA > valB) return params.sortOrder === 'asc' ? 1 : -1;
                return 0;
            });
        }

        const totalRecords = items.length;
        const paginatedItems = items.slice(params.first, params.first + params.rows);
        return { result: paginatedItems, totalRecords };
    },
    getById: async (id) => {
        await new Promise((r) => setTimeout(r, 200));
        const item = DIVISIONS.find((d) => d.id === id);
        if (item) return item;
        throw new Error('Divisi tidak ditemukan');
    },
    create: async (data) => {
        await new Promise((r) => setTimeout(r, 200));
        const newItem = {
            id: `div-${Date.now()}`,
            ...data,
            rowVersion: 'v1',
            status: 'Aktif',
            createdAt: formatCreatedAt(new Date())
        };
        DIVISIONS.unshift(newItem);
        return newItem;
    },
    update: async (id, data) => {
        await new Promise((r) => setTimeout(r, 200));
        const index = DIVISIONS.findIndex((item) => item.id === id);
        if (index > -1) {
            DIVISIONS[index] = { ...DIVISIONS[index], ...data };
            return DIVISIONS[index];
        }
        throw new Error('Divisi tidak ditemukan');
    },
    delete: async (ids) => {
        await new Promise((r) => setTimeout(r, 200));
        const initialLength = DIVISIONS.length;
        const newData = DIVISIONS.filter((item) => !ids.includes(item.id));
        DIVISIONS.length = 0;
        Array.prototype.push.apply(DIVISIONS, newData);
        return { success: DIVISIONS.length < initialLength, ids };
    }
});

/**
 * ==================================
 * API untuk Master Pegawai
 * ==================================
 */
const createPegawaiApi = () => ({
    getAll: async (params) => {
        await new Promise((r) => setTimeout(r, 300));
        let items = [...PEGAWAI];

        if (params.filters) {
            Object.entries(params.filters).forEach(([key, filter]) => {
                if (filter.value !== null && filter.value !== undefined) {
                    items = items.filter((item) => {
                        const itemValue = String(item[key] ?? '').toLowerCase();

                        // --- LOGIC ONE-OF (IN & EXCLUDE) ---
                        if (filter.matchMode === 'in' || filter.matchMode === 'exclude') {
                            let filterValues = [];
                            if (Array.isArray(filter.value)) {
                                filterValues = filter.value;
                            } else if (typeof filter.value === 'string') {
                                filterValues = filter.value.trim() === '' ? [] : [filter.value];
                            } else {
                                filterValues = [filter.value];
                            }

                            const normalizedFilterValues = filterValues.map((v) => String(v).toLowerCase());
                            if (normalizedFilterValues.length === 0) return true;

                            const isFound = normalizedFilterValues.includes(itemValue);
                            return filter.matchMode === 'in' ? isFound : !isFound;
                        }

                        // Filter biasa
                        if (filter.value === '') return true;

                        // --- Logic DateRange / Between ---
                        if (filter.matchMode === 'dateRange' || filter.matchMode === 'between') {
                            const [start, end] = filter.value || [null, null];
                            if (!start && !end) return true;
                            const normalizedDateStr = itemValue.replace(':', '-').replace(':', '-');
                            const itemDate = new Date(normalizedDateStr);
                            if (start && end) return itemDate >= start && itemDate <= end;
                            if (start) return itemDate >= start;
                            if (end) return itemDate <= end;
                            return true;
                        }

                        const filterValue = String(filter.value).toLowerCase();

                        switch (filter.matchMode) {
                            case 'contains':
                                return itemValue.includes(filterValue);
                            case 'notContains':
                                return !itemValue.includes(filterValue);
                            case 'equals':
                                return itemValue === filterValue;
                            case 'notEquals':
                                return itemValue !== filterValue;
                            case 'startsWith':
                                return itemValue.startsWith(filterValue);
                            case 'endsWith':
                                return itemValue.endsWith(filterValue);
                            default:
                                return true;
                        }
                    });
                }
            });
        }
        // ... sort logic ...
        if (params.sortField) {
            items.sort((a, b) => {
                const valA = a[params.sortField];
                const valB = b[params.sortField];
                if (valA < valB) return params.sortOrder === 'asc' ? -1 : 1;
                if (valA > valB) return params.sortOrder === 'asc' ? 1 : -1;
                return 0;
            });
        }
        const totalRecords = items.length;
        const paginatedItems = items.slice(params.first, params.first + params.rows);
        return { result: paginatedItems, totalRecords };
    },
    // ... getById, create, update, delete ...
    getById: async (id) => {
        await new Promise((r) => setTimeout(r, 200));
        const item = PEGAWAI.find((p) => p.id === id);
        if (item) return item;
        throw new Error('Pegawai tidak ditemukan');
    },
    create: async (data) => {
        await new Promise((r) => setTimeout(r, 200));
        const newItem = {
            id: `peg-${Date.now()}`,
            ...data,
            rowVersion: 'v1',
            createdAt: formatCreatedAt(new Date())
        };
        PEGAWAI.unshift(newItem);
        return newItem;
    },
    update: async (id, data) => {
        await new Promise((r) => setTimeout(r, 200));
        const index = PEGAWAI.findIndex((item) => item.id === id);
        if (index > -1) {
            const updatedItem = { ...PEGAWAI[index], ...data };
            PEGAWAI.splice(index, 1);
            PEGAWAI.unshift(updatedItem);
            return updatedItem;
        }
        throw new Error('Pegawai tidak ditemukan');
    },
    delete: async (ids) => {
        await new Promise((r) => setTimeout(r, 200));
        const initialLength = PEGAWAI.length;
        const newData = PEGAWAI.filter((item) => !ids.includes(item.id));
        PEGAWAI.length = 0;
        Array.prototype.push.apply(PEGAWAI, newData);
        return { success: PEGAWAI.length < initialLength, ids };
    }
});

/**
 * ==================================
 * API untuk Master Kantor
 * ==================================
 */
const createKantorApi = () => ({
    getAll: async (params, idDivisi) => {
        console.log('DEBUG KANTOR: ', params, idDivisi);
        await new Promise((r) => setTimeout(r, 300));
        let items = KANTOR.filter((k) => k.idDivisi === idDivisi);

        if (params.filters) {
            Object.entries(params.filters).forEach(([key, filter]) => {
                if (filter.value !== null && filter.value !== undefined) {
                    items = items.filter((item) => {
                        const itemValue = String(item[key] ?? '').toLowerCase();

                        // --- LOGIC ONE-OF (IN & EXCLUDE) ---
                        if (filter.matchMode === 'in' || filter.matchMode === 'exclude') {
                            let filterValues = [];
                            if (Array.isArray(filter.value)) {
                                filterValues = filter.value;
                            } else if (typeof filter.value === 'string') {
                                filterValues = filter.value.trim() === '' ? [] : [filter.value];
                            } else {
                                filterValues = [filter.value];
                            }

                            const normalizedFilterValues = filterValues.map((v) => String(v).toLowerCase());
                            if (normalizedFilterValues.length === 0) return true;

                            const isFound = normalizedFilterValues.some((val) => val === itemValue);

                            return filter.matchMode === 'in' ? isFound : !isFound;
                        }

                        // --- LOGIC DATE RANGE / BETWEEN ---
                        if (filter.matchMode === 'dateRange' || filter.matchMode === 'between') {
                            const [start, end] = filter.value || [null, null];
                            if (!start && !end) return true;

                            const normalizedDateStr = itemValue.replace(':', '-').replace(':', '-');
                            const itemDate = new Date(normalizedDateStr);

                            if (start && end) {
                                return itemDate >= start && itemDate <= end;
                            } else if (start) {
                                return itemDate >= start;
                            } else if (end) {
                                return itemDate <= end;
                            }
                            return true;
                        }

                        // Logic string standar
                        if (filter.value === '') return true;
                        const filterValue = String(filter.value).toLowerCase();

                        switch (filter.matchMode) {
                            case 'contains':
                                return itemValue.includes(filterValue);
                            case 'notContains':
                                return !itemValue.includes(filterValue);
                            case 'equals':
                                return itemValue === filterValue;
                            case 'notEquals':
                                return itemValue !== filterValue;
                            case 'startsWith':
                                return itemValue.startsWith(filterValue);
                            case 'endsWith':
                                return itemValue.endsWith(filterValue);
                            default:
                                return true;
                        }
                    });
                }
            });
        }

        // ... sort logic ...
        if (params.sortField) {
            items.sort((a, b) => {
                const valA = a[params.sortField];
                const valB = b[params.sortField];
                if (valA < valB) return params.sortOrder === 'asc' ? -1 : 1;
                if (valA > valB) return params.sortOrder === 'asc' ? 1 : -1;
                return 0;
            });
        }

        const totalRecords = items.length;
        const paginatedItems = items.slice(params.first, params.first + params.rows);
        return { result: paginatedItems, totalRecords };
    },
    // ... getByDivisi, getById, create, update, delete (sama seperti sebelumnya) ...
    getByDivisi: async (idDivisi) => {
        await new Promise((r) => setTimeout(r, 200));
        const items = KANTOR.filter((k) => k.idDivisi === idDivisi);
        return { data: items, totalRecords: items.length };
    },
    getById: async (id) => {
        await new Promise((r) => setTimeout(r, 200));
        const item = KANTOR.find((k) => k.id === id);
        if (item) return item;
        throw new Error('Kantor tidak ditemukan');
    },
    create: async (data) => {
        await new Promise((r) => setTimeout(r, 200));
        let newKantorArray = [...KANTOR];
        if (data.isPrimary) {
            newKantorArray = newKantorArray.map((k) => {
                if (k.idDivisi === data.idDivisi) return { ...k, isPrimary: false };
                return k;
            });
        }
        const newItem = {
            id: `kan-${Date.now()}`,
            ...data,
            rowVersion: 'v1',
            createdAt: formatCreatedAt(new Date())
        };
        newKantorArray.unshift(newItem);
        KANTOR.length = 0;
        Array.prototype.push.apply(KANTOR, newKantorArray);
        return { data: newItem };
    },
    update: async (id, data) => {
        await new Promise((r) => setTimeout(r, 200));
        const index = KANTOR.findIndex((item) => item.id === id);
        if (index > -1) {
            let newKantorArray = [...KANTOR];
            if (data.isPrimary) {
                newKantorArray = newKantorArray.map((k) => {
                    if (k.idDivisi === data.idDivisi && k.id !== id) return { ...k, isPrimary: false };
                    return k;
                });
            }
            const updatedItem = { ...newKantorArray.find((k) => k.id === id), ...data };
            newKantorArray = newKantorArray.filter((k) => k.id !== id);
            newKantorArray.unshift(updatedItem);
            KANTOR.length = 0;
            Array.prototype.push.apply(KANTOR, newKantorArray);
            return updatedItem;
        }
        throw new Error('Kantor tidak ditemukan');
    },
    delete: async (ids) => {
        await new Promise((r) => setTimeout(r, 200));
        const initialLength = KANTOR.length;
        const newData = KANTOR.filter((item) => !ids.includes(item.id));
        KANTOR.length = 0;
        Array.prototype.push.apply(KANTOR, newData);
        return { success: KANTOR.length < initialLength, ids };
    }
});

export const divisionApi = createDivisionApi();
export const pegawaiApi = createPegawaiApi();
export const kantorApi = createKantorApi();
