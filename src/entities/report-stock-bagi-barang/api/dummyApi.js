// Dummy data untuk Inquiries Isi Nama


const DUMMY_DATA = Array.from({ length: 125 }, (_, i) => ({
  id: `item-${i + 1}`,
  rowVersion: 'v1',
  tes: `tes ${i + 1}`
}));

const createDummyApi = (entityName) => ({
  getAll: async (params) => {
    console.log(`[DUMMY API] Fetching all '${entityName}' with params:`, params);
    await new Promise(r => setTimeout(r, 400));
    let items = [...DUMMY_DATA];
    if (params.filters) {
        Object.entries(params.filters).forEach(([key, filter]) => {
            if (filter.value !== null && filter.value !== undefined && filter.value !== '') {
                if (typeof DUMMY_DATA[0]?.[key] === 'boolean') {
                    items = items.filter(item => item[key] === filter.value);
                } else {
                    items = items.filter(item => String(item[key]).toLowerCase().includes(String(filter.value).toLowerCase()));
                }
            }
        });
    }
    if (params.sortField) {
        items.sort((a, b) => {
            const valA = a[params.sortField]; const valB = b[params.sortField];
            if (valA < valB) return params.sortOrder === 'asc' ? -1 : 1;
            if (valA > valB) return params.sortOrder === 'asc' ? 1 : -1;
            return 0;
        });
    }
    const totalRecords = items.length;
    const paginatedItems = items.slice(params.first, params.first + params.rows);
    return { result: paginatedItems, totalRecords };
  },
  create: async (data) => {
    console.log(`[DUMMY API] Creating '${entityName}' with data:`, data);
    await new Promise(r => setTimeout(r, 300));
    const newItem = { id: `item-${Date.now()}`, ...data, rowVersion: 'v1' };
    DUMMY_DATA.unshift(newItem);
    return newItem;
  },
  update: async (id, data) => {
    console.log(`[DUMMY API] Updating '${entityName}' ${id} with data:`, data);
    await new Promise(r => setTimeout(r, 300));
    const index = DUMMY_DATA.findIndex(item => item.id === id);
    if (index > -1) { DUMMY_DATA[index] = { ...DUMMY_DATA[index], ...data }; return DUMMY_DATA[index]; }
    throw new Error('Data not found');
  },
  delete: async (ids) => {
    console.log(`[DUMMY API] Deleting '${entityName}' with IDs:`, ids);
    await new Promise(r => setTimeout(r, 500));
    const initialLength = DUMMY_DATA.length;
    const newData = DUMMY_DATA.filter(item => !ids.includes(item.id));
    DUMMY_DATA.length = 0; Array.prototype.push.apply(DUMMY_DATA, newData);
    return { success: DUMMY_DATA.length < initialLength, ids };
  },
});
export const ReportStockBagiBarangApi = createDummyApi('Inquiries Isi Nama');
