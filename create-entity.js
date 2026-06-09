const fs = require('fs');
const path = require('path');
const readline = require('readline');

// --- UTILITIES (Fungsi Bantuan & Konfigurasi) ---
const colors = {
    reset: "\x1b[0m", bright: "\x1b[1m", red: "\x1b[31m", green: "\x1b[32m",
    yellow: "\x1b[33m", blue: "\x1b[34m", magenta: "\x1b[35m", cyan: "\x1b[36m",
};

const log = {
    info: (msg) => console.log(`${colors.cyan}${msg}${colors.reset}`),
    success: (msg) => console.log(`${colors.green}${msg}${colors.reset}`),
    warning: (msg) => console.log(`${colors.yellow}${msg}${colors.reset}`),
    error: (msg) => console.error(`${colors.red}${msg}${colors.reset}`),
    final: (msg) => console.log(`${colors.bright}${colors.green}${msg}${colors.reset}`),
};

function toPascalCase(str) {
    return str.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('');
}
function toCamelCase(str) {
    const pascal = toPascalCase(str);
    return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}
function toTitleCase(str) {
    return str.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const askQuestion = (query) => new Promise(resolve => rl.question(query, resolve));

// --- MAIN SCRIPT EXECUTION ---
async function main() {
    log.info("--- Micro Frontend Entity Generator ---");

    const entityName = await askQuestion(`${colors.yellow}Masukkan nama entitas baru (kebab-case, cth: master-karyawan): ${colors.reset}`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entityName)) {
        log.error('Format nama entitas tidak valid. Gunakan kebab-case.');
        return rl.close();
    }

    const prefixRoutes = await askQuestion(`${colors.yellow}Masukkan prefix routes (cth: /app/master/karyawan/) Harus diawali dan diakhiri dengan /: ${colors.reset}`);

    log.info("\nPilih tipe template untuk entitas:");
    log.info("1. Single-Page (CRUD dalam satu tabel, lazy-loading)");
    log.info("2. Multi-Page (Halaman list dan form terpisah)");
    const templateType = await askQuestion(`${colors.yellow}Masukkan pilihan (1 atau 2): ${colors.reset}`);

    if (templateType !== '1' && templateType !== '2') {
        log.error("Pilihan tidak valid. Harap masukkan 1 atau 2.");
        return rl.close();
    }

    log.info(`\nMembuat entitas '${entityName}' dengan template ${templateType === '1' ? 'Single-Page' : 'Multi-Page'}...`);
    createEntity(prefixRoutes, entityName, templateType);
    rl.close();
}

// --- CORE FUNCTIONS ---

/**
 * Membuat struktur direktori dan file untuk entitas baru.
 */
function createEntity(prefixRoutes, kebabCaseName, templateType) {
    const pascalCaseName = toPascalCase(kebabCaseName);
    const camelCaseName = toCamelCase(kebabCaseName);
    const titleCaseName = toTitleCase(kebabCaseName);

    const names = { kebabCaseName, pascalCaseName, camelCaseName, titleCaseName };
    const entityPath = path.join(__dirname, 'src', 'entities', kebabCaseName);

    const dirs = [
        entityPath, path.join(entityPath, 'api'), path.join(entityPath, 'components'),
        path.join(entityPath, 'hooks'), path.join(entityPath, 'pages'),
        path.join(entityPath, 'redux'), path.join(entityPath, 'style'),
    ];

    dirs.forEach(dir => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
            log.success(`Direktori dibuat: ${dir}`);
        }
    });

    const filesToCreate = templateType === '1'
        ? getSinglePageTemplates(names, entityPath)
        : getMultiPageTemplates(names, entityPath, prefixRoutes);

    for (const [filePath, content] of Object.entries(filesToCreate)) {
        fs.writeFileSync(filePath, content.trimStart());
        log.success(`File dibuat: ${filePath}`);
    }

    updateProjectFiles(names);
}

/**
 * Memperbarui file-file inti proyek untuk mengintegrasikan entitas baru.
 */
function updateProjectFiles({ kebabCaseName, pascalCaseName, camelCaseName }) {
    // Update src/store/index.js
    try {
        const storeIndexPath = path.join(__dirname, 'src', 'store', 'index.js');
        let content = fs.readFileSync(storeIndexPath, 'utf8');
        const importMarker = "import { configureStore } from '@reduxjs/toolkit';";
        const newImport = `import ${camelCaseName}Reducer from '../entities/${kebabCaseName}/redux/${camelCaseName}.reducer';`;
        if (!content.includes(newImport)) {
            content = content.replace(importMarker, `${importMarker}\n${newImport}`);
        }
        const reducerMarker = "// JANGAN HAPUS KOMEN INI (untuk generate entity)";
        const newReducer = `\n        ${camelCaseName}: ${camelCaseName}Reducer,`;
        if (!content.includes(`${camelCaseName}:`)) {
            content = content.replace(reducerMarker, `${reducerMarker}${newReducer}`);
        }
        fs.writeFileSync(storeIndexPath, content);
        log.success('File diperbarui: src/store/index.js');
    } catch (error) {
        log.error(`Gagal memperbarui src/store/index.js: ${error.message}`);
    }

    // Update src/MainRoutes.jsx
    const mainRoutesPath = path.join(__dirname, 'src', 'MainRoutes.jsx');
    try {
        let mainRoutesContent = fs.readFileSync(mainRoutesPath, 'utf8');

        // Tambahkan lazy load untuk rute entitas baru
        const lazyLoadMarker = "import { store } from './store';"; // Ganti dengan marker yang lebih unik
        const newLazyLoad = `const ${pascalCaseName}Routes = React.lazy(() => import('./entities/${kebabCaseName}'));`;

        if (!mainRoutesContent.includes(newLazyLoad)) {
            mainRoutesContent = mainRoutesContent.replace(lazyLoadMarker, `${lazyLoadMarker}\n\n${newLazyLoad}`);
        }

        // Tambahkan rute baru di dalam <Routes>
        const entityRoutesMarker = "{/* // JANGAN HAPUS KOMEN INI (untuk generate entity) */}";
        const newRoute = `<Route path="/${kebabCaseName}/*" element={<${pascalCaseName}Routes />} />`;
        if (!mainRoutesContent.includes(newRoute)) {
            mainRoutesContent = mainRoutesContent.replace(entityRoutesMarker, `${entityRoutesMarker}\n            ${newRoute}`);
        }

        fs.writeFileSync(mainRoutesPath, mainRoutesContent);
        log.success('File diperbarui: src/MainRoutes.jsx');
    } catch (error) {
        log.error(`Gagal memperbarui src/MainRoutes.jsx: ${error.message}`);
    }

    // Update src/internal/App.jsx (untuk menu navigasi di mode standalone)
    try {
        const appPath = path.join(__dirname, 'src', 'internal', 'App.jsx');
        let content = fs.readFileSync(appPath, 'utf8');
        const routesConfigMarker = "const routesConfig = [";
        const newRouteConfig = `\n    { path: '/${kebabCaseName}', label: '${toTitleCase(kebabCaseName)}', icon: 'pi pi-fw pi-box' },`;
        if (!content.includes(`path: '/${kebabCaseName}'`)) {
            content = content.replace(routesConfigMarker, `${routesConfigMarker}${newRouteConfig}`);
        }
        fs.writeFileSync(appPath, content);
        log.success('File diperbarui: src/internal/App.jsx');
    } catch (error) {
        log.error(`Gagal memperbarui src/internal/App.jsx: ${error.message}`);
    }

    log.final(`\nEntitas '${kebabCaseName}' berhasil dibuat!`);
    log.warning('Jalankan ulang server pengembangan Anda untuk melihat hasilnya.');
}


// --- TEMPLATE GENERATORS ---

/**
 * Menghasilkan template untuk pola Single-Page (CRUD dalam satu tabel).
 */
function getSinglePageTemplates({ kebabCaseName, pascalCaseName, camelCaseName, titleCaseName }, entityPath) {
    const files = {};
    // KONTEN SINGLE-PAGE DARI VERSI SEBELUMNYA TETAP SAMA
    files[path.join(entityPath, 'api', `dummyApi.js`)] = `
// Dummy data untuk Master Inventaris
const DUMMY_DATA = Array.from({ length: 125 }, (_, i) => ({
  id: \`item-\${i + 1}\`,
  rowVersion: 'v1',
  itemCode: \`SKU-\${String(i + 1).padStart(4, '0')}\`,
  itemName: \`Produk Inventaris \${i + 1}\`,
  quantity: Math.floor(Math.random() * 200) + 1,
  location: \`Rak \${String.fromCharCode(65 + (i % 10))}-\${(i % 5) + 1}\`,
}));

const createDummyApi = (entityName) => ({
  getAll: async (params) => {
    console.log(\`[DUMMY API] Fetching all '\${entityName}' with params:\`, params);
    await new Promise(r => setTimeout(r, 400)); // Simulate network delay

    let items = [...DUMMY_DATA];

    // Simulate server-side filtering
    if (params.filters) {
        Object.entries(params.filters).forEach(([key, filter]) => {
            if (filter.value !== null && filter.value !== undefined && filter.value !== '') {
                items = items.filter(item => 
                    String(item[key]).toLowerCase().includes(String(filter.value).toLowerCase())
                );
            }
        });
    }

    // Simulate server-side sorting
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

  create: async (data) => {
    console.log(\`[DUMMY API] Creating '\${entityName}' with data:\`, data);
    await new Promise(r => setTimeout(r, 300));
    const newItem = { id: \`item-\${Date.now()}\`, ...data, rowVersion: 'v1' };
    DUMMY_DATA.unshift(newItem);
    return newItem;
  },

  update: async (id, data) => {
    console.log(\`[DUMMY API] Updating '\${entityName}' \${id} with data:\`, data);
    await new Promise(r => setTimeout(r, 300));
    const index = DUMMY_DATA.findIndex(item => item.id === id);
    if (index > -1) {
        DUMMY_DATA[index] = { ...DUMMY_DATA[index], ...data };
        return DUMMY_DATA[index];
    }
    throw new Error('Data not found');
  },

  delete: async (ids) => {
    console.log(\`[DUMMY API] Deleting '\${entityName}' with IDs:\`, ids);
    await new Promise(r => setTimeout(r, 500));
    const initialLength = DUMMY_DATA.length;
    const newData = DUMMY_DATA.filter(item => !ids.includes(item.id));
    DUMMY_DATA.length = 0; // Clear original array
    Array.prototype.push.apply(DUMMY_DATA, newData); // Push new data
    return { success: DUMMY_DATA.length < initialLength, ids };
  },
});

export const ${camelCaseName}Api = createDummyApi('${titleCaseName}');
`;
    files[path.join(entityPath, 'index.jsx')] = `
import React, { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';

const Landing${pascalCaseName} = lazy(() => import('./pages/Landing${pascalCaseName}'));

const ${pascalCaseName}Routes = () => (
  <Routes>
    <Route path="/" element={<Landing${pascalCaseName} />} />
  </Routes>
);

export default ${pascalCaseName}Routes;
`;
    files[path.join(entityPath, 'pages', `Landing${pascalCaseName}.jsx`)] = `
import React, { useMemo } from 'react';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputNumber } from 'primereact/inputnumber';
import { Controller } from 'react-hook-form';

import Header from '../../../shared/components/Header';
import DataTableAdd from '../../../shared/components/table/DataTableAdd';
import { use${pascalCaseName} } from '../hooks/use${pascalCaseName}';
import '../style/styles.css';

const Landing${pascalCaseName} = () => {
    const {
        items, loading, totalRecords, lazyState, selectedItems, createNewData, editMode, editingRow,
        control, errors, handleSubmit,
        setSelectedItems, handleStartNew, onSaveSubmit, handleCancelEditing, handleDeleteBulkRows,
        handleStartEditing, handleDeleteOneRow, onPage, onSort, onFilter,
    } = use${pascalCaseName}();

    const getError = (fieldName) => errors[fieldName] && <small className="p-error">{errors[fieldName].message}</small>;

    const columns = useMemo(() => [
        {
            field: 'actions',
            header: 'Action',
            body: (rowData) => {
                if (editMode && rowData.id === editingRow.id) {
                    return (
                        <div className="flex gap-2">
                            <Button icon="pi pi-check" severity="success" rounded text onClick={handleSubmit(onSaveSubmit)} tooltip="Save" />
                            <Button icon="pi pi-times" severity="danger" rounded text onClick={handleCancelEditing} tooltip="Cancel" />
                        </div>
                    );
                }
                return (
                    <div className="flex gap-2">
                        <Button icon="pi pi-pencil" rounded text disabled={createNewData || editMode} onClick={() => handleStartEditing(rowData)} tooltip="Edit" />
                        <Button icon="pi pi-trash" severity="danger" rounded text disabled={createNewData || editMode} onClick={() => handleDeleteOneRow(rowData)} tooltip="Delete" />
                    </div>
                );
            },
        },
        {
            field: 'itemCode', header: 'Item Code', sortable: true, filter: true,
            body: (rowData) => (editMode && rowData.id === editingRow.id) ? (
                <Controller name="itemCode" control={control} rules={{ required: 'Item Code is required.' }}
                    render={({ field, fieldState }) => (
                        <div>
                            <InputText {...field} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} placeholder="e.g., SKU-001" />
                            {getError('itemCode')}
                        </div>
                    )}
                />
            ) : rowData.itemCode,
            newform: createNewData ? (
                <Controller name="itemCode" control={control} rules={{ required: 'Item Code is required.' }}
                    render={({ field, fieldState }) => (
                        <div>
                            <InputText {...field} autoFocus className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} placeholder="e.g., SKU-001" />
                            {getError('itemCode')}
                        </div>
                    )}
                />
            ) : null,
        },
        {
            field: 'itemName', header: 'Item Name', sortable: true, filter: true,
            body: (rowData) => (editMode && rowData.id === editingRow.id) ? (
                <Controller name="itemName" control={control} rules={{ required: 'Item Name is required.' }}
                    render={({ field, fieldState }) => (
                        <div>
                            <InputText {...field} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} />
                            {getError('itemName')}
                        </div>
                    )}
                />
            ) : rowData.itemName,
            newform: createNewData ? (
                <Controller name="itemName" control={control} rules={{ required: 'Item Name is required.' }}
                    render={({ field, fieldState }) => (
                        <div>
                            <InputText {...field} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} />
                            {getError('itemName')}
                        </div>
                    )}
                />
            ) : null,
        },
        {
            field: 'quantity', header: 'Quantity', sortable: true, filter: false,
            body: (rowData) => (editMode && rowData.id === editingRow.id) ? (
                <Controller name="quantity" control={control} rules={{ required: 'Quantity is required.', min: { value: 0, message: 'Min value is 0' } }}
                    render={({ field, fieldState }) => (
                        <div>
                            <InputNumber {...field} onValueChange={(e) => field.onChange(e.value)} mode="decimal" showButtons min={0} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} />
                            {getError('quantity')}
                        </div>
                    )}
                />
            ) : rowData.quantity,
            newform: createNewData ? (
                <Controller name="quantity" control={control} rules={{ required: 'Quantity is required.', min: { value: 0, message: 'Min value is 0' } }}
                    render={({ field, fieldState }) => (
                        <div>
                            <InputNumber {...field} onValueChange={(e) => field.onChange(e.value)} mode="decimal" showButtons min={0} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} />
                            {getError('quantity')}
                        </div>
                    )}
                />
            ) : null,
        },
        {
            field: 'location', header: 'Location', sortable: true, filter: true,
            body: (rowData) => (editMode && rowData.id === editingRow.id) ? (
                <Controller name="location" control={control} rules={{ required: 'Location is required.' }}
                    render={({ field, fieldState }) => (
                        <div>
                            <InputText {...field} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} />
                            {getError('location')}
                        </div>
                    )}
                />
            ) : rowData.location,
            newform: createNewData ? (
                <Controller name="location" control={control} rules={{ required: 'Location is required.' }}
                    render={({ field, fieldState }) => (
                        <div>
                            <InputText {...field} className={fieldState.invalid ? 'p-invalid' : ''} style={{ width: '100%' }} />
                            {getError('location')}
                        </div>
                    )}
                />
            ) : null,
        }
    ], [control, errors, createNewData, editMode, editingRow, handleSubmit, handleCancelEditing, handleStartEditing, handleDeleteOneRow]);

    return (
        <div className="${kebabCaseName}-page">
            <Header title="${titleCaseName}" showExportButton={false} showImportButton={false} showFilter={false} showSort={false} showNewButton={false} showSearch={false} />
            <div className="card" style={{ background: 'var(--surface-card)', padding: '0.8rem', borderRadius: '10px', marginBottom: '1rem' }}>
                <DataTableAdd
                    title="Item List"
                    dataKey="id"
                    value={items}
                    loading={loading}
                    columns={columns}
                    selectedItems={selectedItems}
                    setSelectedItems={setSelectedItems}
                    lazyState={lazyState}
                    totalRecords={totalRecords}
                    onPage={onPage}
                    onSort={onSort}
                    onFilter={onFilter}
                    createNewData={createNewData}
                    setCreateNewData={handleStartNew}
                    onSaveNew={handleSubmit(onSaveSubmit)}
                    onDeleteSelected={handleDeleteBulkRows}
                    editMode={editMode}
                    canCreate={true}
                    canDelete={true}
                />
            </div>
        </div>
    );
};

export default Landing${pascalCaseName};
`;
    files[path.join(entityPath, 'style', 'styles.css')] = `
/* Custom styles for ${kebabCaseName} */
.${kebabCaseName}-page .p-datatable .p-datatable-tbody > tr > td {
    padding: 0.5rem 1rem; /* Adjust cell padding for inline forms */
}
`;
    files[path.join(entityPath, 'redux', `${camelCaseName}.reducer.js`)] = `
import { createSlice } from '@reduxjs/toolkit';
import { getData, addData, updateData, deleteData } from './${camelCaseName}.thunks';

const initialState = {
    items: [],
    loading: false,
    error: null,
    totalRecords: 0,
    lazyState: {
        first: 0,
        rows: 10,
        page: 1,
        sortField: 'itemCode',
        sortOrder: 'asc',
        filters: {
            'itemCode': { value: '', matchMode: 'contains' },
            'itemName': { value: '', matchMode: 'contains' },
            'location': { value: '', matchMode: 'contains' },
        }
    }
};

const ${camelCaseName}Slice = createSlice({
    name: '${camelCaseName}',
    initialState,
    reducers: {
        setLazyState: (state, action) => {
            state.lazyState = action.payload;
        },
        resetLazyState: (state) => {
            state.lazyState = initialState.lazyState;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getData.pending, (state) => {
                state.loading = true;
            })
            .addCase(getData.fulfilled, (state, action) => {
                state.loading = false;
                state.items = action.payload.result;
                state.totalRecords = action.payload.totalRecords;
            })
            .addMatcher(
                (action) => [getData.rejected, addData.rejected, updateData.rejected, deleteData.rejected].includes(action.type),
                (state, action) => {
                    state.loading = false;
                    state.error = action.payload;
                }
            );
    }
});

export const { setLazyState, resetLazyState } = ${camelCaseName}Slice.actions;
export default ${camelCaseName}Slice.reducer;
`;
    files[path.join(entityPath, 'redux', `${camelCaseName}.thunks.js`)] = `
import { createAsyncThunk } from '@reduxjs/toolkit';
import { ${camelCaseName}Api } from '../api/dummyApi';

export const getData = createAsyncThunk('${camelCaseName}/getData', async (params, { rejectWithValue }) => {
    try {
        return await ${camelCaseName}Api.getAll(params);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});

export const addData = createAsyncThunk('${camelCaseName}/create', async (data, { rejectWithValue }) => {
    try {
        return await ${camelCaseName}Api.create(data);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});

export const updateData = createAsyncThunk('${camelCaseName}/update', async ({ id, data }, { rejectWithValue }) => {
    try {
        return await ${camelCaseName}Api.update(id, data);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});

export const deleteData = createAsyncThunk('${camelCaseName}/delete', async (ids, { rejectWithValue }) => {
    try {
        return await ${camelCaseName}Api.delete(ids);
    } catch (e) {
        return rejectWithValue(e.message);
    }
});
`;
    files[path.join(entityPath, 'hooks', `use${pascalCaseName}.js`)] = `
import { useEffect, useState, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { useRevoAppContext } from '@revoapp/revoapp';

import { addData, deleteData, getData, updateData } from '../redux/${camelCaseName}.thunks';
import { setLazyState, resetLazyState } from '../redux/${camelCaseName}.reducer';
import { multipleDeleteMessage } from '../../../shared/services/multipleDeleteMessage';

export const use${pascalCaseName} = () => {
    const dispatch = useDispatch();
    const { showRevoAppToast, showRevoConfirmDialog } = useRevoAppContext();
    const { items, loading, totalRecords, lazyState } = useSelector((state) => state.${camelCaseName});

    const [selectedItems, setSelectedItems] = useState([]);
    const [createNewData, setCreateNewData] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [editingRow, setEditingRow] = useState(null);

    const { control, handleSubmit, reset, formState: { errors } } = useForm({
        defaultValues: {
            itemCode: '',
            itemName: '',
            quantity: 0,
            location: ''
        }
    });

    const loadData = useCallback(() => {
        dispatch(getData(lazyState));
    }, [dispatch, lazyState]);

    useEffect(() => {
        dispatch(resetLazyState());
    }, [dispatch]);

    useEffect(() => {
        loadData();
    }, [lazyState, loadData]);

    const resetFormAndState = () => {
        reset({ itemCode: '', itemName: '', quantity: 0, location: '' });
        setCreateNewData(false);
        setEditMode(false);
        setEditingRow(null);
    };

    const onSaveSubmit = async (formData) => {
        const action = editMode
            ? updateData({ id: editingRow.id, data: { ...editingRow, ...formData } })
            : addData(formData);
        
        try {
            await dispatch(action).unwrap();
            showRevoAppToast('success', 'Success', \`Data has been successfully \${editMode ? 'updated' : 'created'}.\`);
            resetFormAndState();
            loadData();
        } catch (error) {
            showRevoAppToast('error', 'Error', error || 'Failed to save data.');
        }
    };

    const handleDelete = async (ids) => {
        try {
            await dispatch(deleteData(ids)).unwrap();
            showRevoAppToast('success', 'Success', 'Selected data has been deleted.');
            setSelectedItems([]);
            loadData();
        } catch (error) {
            showRevoAppToast('error', 'Error', error || 'Failed to delete data.');
        }
    };

    const handleStartNew = (isNew) => {
        setCreateNewData(isNew);
        setEditMode(false);
        setEditingRow(null);
        reset({ itemCode: '', itemName: '', quantity: 0, location: '' });
        if (isNew && lazyState.first !== 0) {
            dispatch(setLazyState({ ...lazyState, first: 0, page: 1 }));
        }
    };

    const handleStartEditing = (rowData) => {
        setEditMode(true);
        setEditingRow(rowData);
        setCreateNewData(false);
        reset(rowData);
    };

    const handleCancelEditing = () => {
        resetFormAndState();
    };

    const handleDeleteOneRow = (data) => {
        showRevoConfirmDialog(
            'Confirm Deletion',
            \`Are you sure you want to delete "\${data.itemName}"?\`,
            () => handleDelete([data.id])
        );
    };

    const handleDeleteBulkRows = () => {
        showRevoConfirmDialog(
            'Confirm Bulk Deletion',
            multipleDeleteMessage(selectedItems, 'itemName', '${titleCaseName}'),
            () => handleDelete(selectedItems.map(item => item.id))
        );
    };

    const onPage = (e) => dispatch(setLazyState({ ...lazyState, first: e.first, rows: e.rows, page: e.page }));
    const onSort = (e) => dispatch(setLazyState({ ...lazyState, sortField: e.sortField, sortOrder: e.sortOrder === 1 ? 'asc' : 'desc' }));
    const onFilter = (e) => dispatch(setLazyState({ ...lazyState, first: 0, page: 1, filters: e.filters }));

    return {
        items, loading, totalRecords, lazyState, selectedItems, createNewData, editMode, editingRow,
        control, errors, handleSubmit,
        setSelectedItems, handleStartNew, onSaveSubmit, handleCancelEditing, handleDeleteBulkRows,
        handleStartEditing, handleDeleteOneRow, onPage, onSort, onFilter
    };
};
`;
    return files;
}

/**
 * Menghasilkan template untuk pola Multi-Page (list & form terpisah).
 */
function getMultiPageTemplates({kebabCaseName, pascalCaseName, camelCaseName, titleCaseName }, entityPath, prefixRoutes) {
    const files = {};
    // [ MULAI KONTEN BARU UNTUK MULTI-PAGE ]
    files[path.join(entityPath, 'api', `dummyApi.js`)] = `
// Dummy data untuk Master Karyawan
const DUMMY_DATA = Array.from({ length: 75 }, (_, i) => ({
  id: \`emp-\${1001 + i}\`,
  rowVersion: 'v1',
  employeeId: \`EMP\${String(1001 + i)}\`,
  fullName: \`Karyawan \${1001 + i}\`,
  email: \`karyawan.\${1001 + i}@example.com\`,
  department: ['IT', 'Human Resources', 'Finance', 'Marketing', 'Operations'][i % 5],
  status: (i % 10 === 0) ? 'Inactive' : 'Active',
}));

const createDummyApi = (entityName) => ({
  getAll: async (params) => {
    console.log(\`[DUMMY API] Fetching all '\${entityName}' with params:\`, params);
    await new Promise(r => setTimeout(r, 400));

    let items = [...DUMMY_DATA];

    if (params.filters) {
        Object.entries(params.filters).forEach(([key, filter]) => {
            if (filter.value) {
                items = items.filter(item => 
                    String(item[key]).toLowerCase().includes(String(filter.value).toLowerCase())
                );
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
    console.log(\`[DUMMY API] Fetching '\${entityName}' with ID:\`, id);
    await new Promise(r => setTimeout(r, 300));
    const item = DUMMY_DATA.find(d => d.id === id);
    if (item) return item;
    throw new Error('Data not found');
  },
  create: async (data) => {
    console.log(\`[DUMMY API] Creating '\${entityName}' with data:\`, data);
    await new Promise(r => setTimeout(r, 300));
    const newId = \`emp-\${Date.now()}\`;
    const newItem = { id: newId, employeeId: \`EMP\${Date.now()}\`, ...data, rowVersion: 'v1' };
    DUMMY_DATA.unshift(newItem);
    return newItem;
  },
  update: async (id, data) => {
    console.log(\`[DUMMY API] Updating '\${entityName}' \${id} with data:\`, data);
    await new Promise(r => setTimeout(r, 300));
    const index = DUMMY_DATA.findIndex(item => item.id === id);
    if (index > -1) { DUMMY_DATA[index] = { ...DUMMY_DATA[index], ...data }; return DUMMY_DATA[index]; }
    throw new Error('Data not found');
  },
  delete: async (ids) => {
    console.log(\`[DUMMY API] Deleting '\${entityName}' with IDs:\`, ids);
    await new Promise(r => setTimeout(r, 500));
    const initialLength = DUMMY_DATA.length;
    const newData = DUMMY_DATA.filter(item => !ids.includes(item.id));
    DUMMY_DATA.length = 0; Array.prototype.push.apply(DUMMY_DATA, newData);
    return { success: DUMMY_DATA.length < initialLength, ids };
  },
});
export const ${camelCaseName}Api = createDummyApi('${titleCaseName}');
`;
    files[path.join(entityPath, 'index.jsx')] = `
import React, { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
const Landing${pascalCaseName} = lazy(() => import('./pages/Landing${pascalCaseName}'));
const ${pascalCaseName}Form = lazy(() => import('./pages/Form${pascalCaseName}'));
const ${pascalCaseName}Routes = () => (
  <Routes>
    <Route path="/" element={<Landing${pascalCaseName} />} />
    <Route path="/new" element={<${pascalCaseName}Form mode="create" />} />
    <Route path="/edit/:id" element={<${pascalCaseName}Form mode="edit" />} />
    <Route path="/view/:id" element={<${pascalCaseName}Form mode="view" />} />
  </Routes>
);
export default ${pascalCaseName}Routes;
`;
    files[path.join(entityPath, 'pages', `Landing${pascalCaseName}.jsx`)] = `
import React, { useMemo } from 'react';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import Header from '../../../shared/components/Header';
import ConfirmToast from '../../../shared/components/ConfirmToast';
import DataTableAdd from '../../../shared/components/table/DataTableAdd';
import { useLanding${pascalCaseName} } from '../hooks/useLanding${pascalCaseName}';
import '../style/styles.css';

const Landing${pascalCaseName} = () => {
    const {
        items, loading, totalRecords, lazyState, selectedItems, itemToDelete,
        setSelectedItems, setItemToDelete, handleNavigate, prepareSingleDelete, prepareBulkDelete, confirmDelete,
        onPage, onSort, onFilter,
    } = useLanding${pascalCaseName}();

    const columns = useMemo(() => [
        {
            field: 'actions',
            header: 'Action',
            body: (rowData) => (
                <div className="flex gap-2">
                    <Button icon="pi pi-eye" rounded text tooltip="View" onClick={() => handleNavigate(\`view/\${rowData.id}\`)} />
                    <Button icon="pi pi-pencil" rounded text tooltip="Edit" onClick={() => handleNavigate(\`edit/\${rowData.id}\`)} />
                    <Button icon="pi pi-trash" rounded text severity="danger" tooltip="Delete" onClick={() => prepareSingleDelete(rowData)} />
                </div>
            )
        },
        { field: 'employeeId', header: 'Employee ID', sortable: true, filter: true },
        { field: 'fullName', header: 'Full Name', sortable: true, filter: true },
        { field: 'email', header: 'Email', sortable: true, filter: true },
        { field: 'department', header: 'Department', sortable: true, filter: true },
        { 
            field: 'status', 
            header: 'Status', 
            sortable: true, 
            filter: true,
            body: (rowData) => {
                const severity = rowData.status === 'Active' ? 'success' : 'danger';
                return <Tag severity={severity} value={rowData.status} />;
            }
        },
    ], [handleNavigate, prepareSingleDelete]);

    return (
        <div className="${kebabCaseName}-page">
            <Header title="${titleCaseName}" onNew={() => handleNavigate('new')} showExportButton={false} showImportButton={false} showFilter={false} showSort={false} showSearch={false} />
            {itemToDelete && <ConfirmToast showConfirm={!!itemToDelete} onAccept={confirmDelete} onReject={() => setItemToDelete(null)} headlineText="Konfirmasi Hapus" subheadlineText={itemToDelete.message} />}
            <div className="card" style={{ background: 'var(--surface-card)', padding: '0.8rem', borderRadius: '10px', marginBottom: '1rem' }}>
                <DataTableAdd
                    title="Daftar Karyawan"
                    value={items}
                    columns={columns}
                    loading={loading}
                    selectedItems={selectedItems}
                    setSelectedItems={setSelectedItems}
                    onDeleteSelected={prepareBulkDelete}
                    lazyState={lazyState}
                    totalRecords={totalRecords}
                    onPage={onPage}
                    onSort={onSort}
                    onFilter={onFilter}
                    canCreate={false}
                    canDelete={true}
                    useLazy
                />
            </div>
        </div>
    );
};
export default Landing${pascalCaseName};
`;
    files[path.join(entityPath, 'pages', `Form${pascalCaseName}.jsx`)] = `
import React from 'react';
import PropTypes from 'prop-types';
import { useParams } from 'react-router-dom';
import { Controller } from 'react-hook-form';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import FormHeader from '../../../shared/components/FormHeader';
import LoadingBlur from '../../../shared/components/LoadingBlur';
import ConfirmToast from '../../../shared/components/ConfirmToast';
import { use${pascalCaseName}Form } from '../hooks/use${pascalCaseName}Form';
import '../style/styles.css';

const ${pascalCaseName}Form = ({ mode }) => {
    const { id } = useParams();
    const {
        pageTitle, control, errors,
        loading, loadingSubmit, loadingDelete,
        handleDelete, handleNavigateBack, handleNavigateToEdit, handleSubmit,
        showCancel, setShowCancel, showDeleteConfirm, setShowDeleteConfirm,
    } = use${pascalCaseName}Form({ mode, id });

    const isViewMode = mode === 'view';
    const statusOptions = ['Active', 'Inactive'];
    const departmentOptions = ['IT', 'Human Resources', 'Finance', 'Marketing', 'Operations'];

    return (
        <>
            <FormHeader title={pageTitle} mode={mode} loadingSubmit={loadingSubmit} loadingDelete={loadingDelete}
                onBack={handleNavigateBack} onSave={handleSubmit} onCancel={() => setShowCancel(true)}
                onEdit={handleNavigateToEdit} onDelete={() => setShowDeleteConfirm(true)}
            />
            <ConfirmToast showConfirm={showCancel} onAccept={handleNavigateBack} onReject={() => setShowCancel(false)} headlineText="Konfirmasi" subheadlineText="Yakin ingin membatalkan?" />
            <ConfirmToast showConfirm={showDeleteConfirm} onAccept={handleDelete} onReject={() => setShowDeleteConfirm(false)} headlineText="Konfirmasi Hapus" subheadlineText="Yakin ingin menghapus data ini?" />

            <div className="card relative" style={{ background: 'var(--surface-card)', padding: '2rem', borderRadius: '10px' }}>
                <LoadingBlur loading={loading} />
                <form onSubmit={handleSubmit} className="p-fluid">
                    <div className="grid">
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="employeeId">Employee ID</label>
                            <Controller name="employeeId" control={control}
                                render={({ field }) => <InputText id={field.name} {...field} disabled />}
                            />
                        </div>
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="fullName">Full Name <span className="text-red-500">*</span></label>
                            <Controller name="fullName" control={control} rules={{ required: 'Full Name is required.' }}
                                render={({ field, fieldState }) => <InputText id={field.name} {...field} autoFocus disabled={isViewMode} className={fieldState.invalid ? 'p-invalid' : ''} />}
                            />
                            {errors.fullName && <small className="p-error">{errors.fullName.message}</small>}
                        </div>
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="email">Email <span className="text-red-500">*</span></label>
                            <Controller name="email" control={control} rules={{ required: 'Email is required.', pattern: { value: /\\S+@\\S+\\.\\S+/, message: 'Invalid email address.' } }}
                                render={({ field, fieldState }) => <InputText id={field.name} {...field} disabled={isViewMode} className={fieldState.invalid ? 'p-invalid' : ''} />}
                            />
                            {errors.email && <small className="p-error">{errors.email.message}</small>}
                        </div>
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="department">Department <span className="text-red-500">*</span></label>
                            <Controller name="department" control={control} rules={{ required: 'Department is required.' }}
                                render={({ field, fieldState }) => <Dropdown id={field.name} {...field} options={departmentOptions} disabled={isViewMode} className={fieldState.invalid ? 'p-invalid' : ''} />}
                            />
                            {errors.department && <small className="p-error">{errors.department.message}</small>}
                        </div>
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="status">Status <span className="text-red-500">*</span></label>
                            <Controller name="status" control={control} rules={{ required: 'Status is required.' }}
                                render={({ field, fieldState }) => <Dropdown id={field.name} {...field} options={statusOptions} disabled={isViewMode} className={fieldState.invalid ? 'p-invalid' : ''} />}
                            />
                            {errors.status && <small className="p-error">{errors.status.message}</small>}
                        </div>
                    </div>
                </form>
            </div>
        </>
    );
};
${pascalCaseName}Form.propTypes = { mode: PropTypes.string.isRequired };
export default ${pascalCaseName}Form;
`;
    files[path.join(entityPath, 'style', 'styles.css')] = `/* Custom styles for ${kebabCaseName} */`;
    files[path.join(entityPath, 'redux', `${camelCaseName}.reducer.js`)] = `
import { createSlice } from '@reduxjs/toolkit';
import { getData, getById, createData, updateData, deleteData } from './${camelCaseName}.thunks';
const initialState = {
    items: [], selectedItem: null, loading: false, error: null, totalRecords: 0,
    lazyState: { 
        first: 0, 
        rows: 10, 
        page: 1, 
        sortField: 'employeeId', 
        sortOrder: 'asc', 
        filters: {
            'employeeId': { value: '', matchMode: 'contains' },
            'fullName': { value: '', matchMode: 'contains' },
            'email': { value: '', matchMode: 'contains' },
            'department': { value: '', matchMode: 'contains' },
            'status': { value: '', matchMode: 'contains' },
        } 
    }
};
const ${camelCaseName}Slice = createSlice({
    name: '${camelCaseName}', initialState,
    reducers: {
        setLazyState: (state, action) => { state.lazyState = action.payload; },
        resetLazyState: (state) => { state.lazyState = initialState.lazyState; }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getData.pending, (state) => { state.loading = true; })
            .addCase(getData.fulfilled, (state, action) => {
                state.loading = false; state.items = action.payload.result; state.totalRecords = action.payload.totalRecords;
            })
            .addCase(getById.fulfilled, (state, action) => { state.selectedItem = action.payload; })
            .addCase(deleteData.fulfilled, (state, action) => {
                state.items = state.items.filter(item => !action.payload.ids.includes(item.id));
            })
            .addMatcher(
                (action) => [getData.rejected, getById.rejected, createData.rejected, updateData.rejected, deleteData.rejected].includes(action.type),
                (state, action) => { state.loading = false; state.error = action.payload; }
            );
    }
});
export const { setLazyState, resetLazyState } = ${camelCaseName}Slice.actions;
export default ${camelCaseName}Slice.reducer;
`;
    files[path.join(entityPath, 'redux', `${camelCaseName}.thunks.js`)] = `
import { createAsyncThunk } from '@reduxjs/toolkit';
import { ${camelCaseName}Api } from '../api/dummyApi';
export const getData = createAsyncThunk('${camelCaseName}/getData', async (params, { rejectWithValue }) => {
    try { return await ${camelCaseName}Api.getAll(params); } catch (e) { return rejectWithValue(e.message); }
});
export const getById = createAsyncThunk('${camelCaseName}/getById', async (id, { rejectWithValue }) => {
    try { return await ${camelCaseName}Api.getById(id); } catch (e) { return rejectWithValue(e.message); }
});
export const createData = createAsyncThunk('${camelCaseName}/create', async (data, { rejectWithValue }) => {
    try { return await ${camelCaseName}Api.create(data); } catch (e) { return rejectWithValue(e.message); }
});
export const updateData = createAsyncThunk('${camelCaseName}/update', async ({ id, data }, { rejectWithValue }) => {
    try { return await ${camelCaseName}Api.update(id, data); } catch (e) { return rejectWithValue(e.message); }
});
export const deleteData = createAsyncThunk('${camelCaseName}/delete', async (ids, { rejectWithValue }) => {
    try { return await ${camelCaseName}Api.delete(ids); } catch (e) { return rejectWithValue(e.message); }
});
`;
    files[path.join(entityPath, 'hooks', `useLanding${pascalCaseName}.js`)] = `
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useRevoAppContext } from '@revoapp/revoapp';
import { deleteData, getData } from '../redux/${camelCaseName}.thunks';
import { setLazyState, resetLazyState } from '../redux/${camelCaseName}.reducer';
import { multipleDeleteMessage } from '../../../shared/services/multipleDeleteMessage';

export const useLanding${pascalCaseName} = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { showRevoAppToast, showRevoConfirmDialog } = useRevoAppContext();
    const { items, loading, totalRecords, lazyState } = useSelector((state) => state.${camelCaseName});

    const [selectedItems, setSelectedItems] = useState([]);
    const [itemToDelete, setItemToDelete] = useState(null);

    useEffect(() => { dispatch(resetLazyState()); }, [dispatch]);
    useEffect(() => { dispatch(getData(lazyState)); }, [lazyState, dispatch]);

    const onPage = (e) => dispatch(setLazyState({ ...lazyState, first: e.first, rows: e.rows, page: e.page + 1 }));
    const onSort = (e) => dispatch(setLazyState({ ...lazyState, sortField: e.sortField, sortOrder: e.sortOrder === 1 ? 'asc' : 'desc' }));
    const onFilter = (e) => dispatch(setLazyState({ ...lazyState, first: 0, page: 1, filters: e.filters }));

    const handleNavigate = (path) => navigate(path);

    const prepareSingleDelete = (item) => setItemToDelete({ items: [item], message: \`Yakin ingin menghapus \${item.fullName}?\` });
    const prepareBulkDelete = () => setItemToDelete({ items: selectedItems, message: multipleDeleteMessage(selectedItems, 'fullName', '${titleCaseName}') });

    const confirmDelete = async () => {
        if (!itemToDelete) return;
        const idsToDelete = itemToDelete.items.map(item => item.id);
        try {
            await dispatch(deleteData(idsToDelete)).unwrap();
            showRevoAppToast('success', 'Berhasil', \`\${idsToDelete.length} data berhasil dihapus\`);
            setItemToDelete(null); setSelectedItems([]);
        } catch (error) { showRevoAppToast('error', 'Error', 'Gagal menghapus data'); }
    };

    return {
        items, loading, totalRecords, lazyState, selectedItems, setSelectedItems, itemToDelete,
        setItemToDelete, handleNavigate, prepareSingleDelete, prepareBulkDelete, confirmDelete,
        onPage, onSort, onFilter,
    };
};
`;
    files[path.join(entityPath, 'hooks', `use${pascalCaseName}Form.js`)] = `
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { useRevoAppContext } from '@revoapp/revoapp';
import { getById, updateData, createData, deleteData } from '../redux/${camelCaseName}.thunks';

export const use${pascalCaseName}Form = ({ mode, id }) => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { showRevoAppToast } = useRevoAppContext();
    const [pageTitle, setPageTitle] = useState('${titleCaseName}');
    const [loading, setLoading] = useState(false);
    const [loadingSubmit, setLoadingSubmit] = useState(false);
    const [loadingDelete, setLoadingDelete] = useState(false);
    const [showCancel, setShowCancel] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const { control, handleSubmit, reset, formState: { errors } } = useForm({
        defaultValues: { 
            id: '', 
            employeeId: '', 
            fullName: '', 
            email: '', 
            department: 'IT', 
            status: 'Active', 
            rowVersion: '' 
        },
    });

    useEffect(() => {
        if (mode === 'create') setPageTitle('Create ${titleCaseName}');
        if (id && (mode === 'edit' || mode === 'view')) {
            setLoading(true);
            dispatch(getById(id)).unwrap()
                .then(data => {
                    reset(data);
                    setPageTitle(\`\${mode === 'edit' ? 'Edit' : 'View'} ${titleCaseName}\`);
                })
                .catch(() => showRevoAppToast('error', 'Error', 'Gagal memuat data.'))
                .finally(() => setLoading(false));
        }
    }, [id, mode, dispatch, reset, showRevoAppToast]);

    const onSubmit = async (data) => {
        setLoadingSubmit(true);
        try {
            const payload = { ...data };
            delete payload.id; // Hapus id dari payload saat create/update
            
            const action = mode === 'edit' ? updateData({ id, data: payload }) : createData(payload);
            await dispatch(action).unwrap();
            showRevoAppToast('success', 'Berhasil', \`Data berhasil \${mode === 'edit' ? 'diperbarui' : 'dibuat'}\`);
            navigate('${prefixRoutes}${kebabCaseName}');
        } catch (err) {
            showRevoAppToast('error', 'Error', \`Gagal \${mode === 'edit' ? 'memperbarui' : 'membuat'} data.\`);
        } finally {
            setLoadingSubmit(false);
        }
    };

    const handleDelete = async () => {
        setLoadingDelete(true);
        try {
            await dispatch(deleteData([id])).unwrap();
            showRevoAppToast('success', 'Berhasil', 'Data berhasil dihapus');
            navigate('${prefixRoutes}${kebabCaseName}');
        } catch (error) { showRevoAppToast('error', 'Error', 'Gagal menghapus data'); }
        finally { setLoadingDelete(false); }
    };

    const handleNavigateBack = () => navigate('${prefixRoutes}${kebabCaseName}');
    const handleNavigateToEdit = () => navigate(\`${prefixRoutes}${kebabCaseName}/edit/\${id}\`);

    return {
        pageTitle, control, errors, loading, loadingSubmit, loadingDelete,
        handleSubmit: handleSubmit(onSubmit), handleDelete, handleNavigateBack, handleNavigateToEdit,
        showCancel, setShowCancel, showDeleteConfirm, setShowDeleteConfirm,
    };
};
`;
    // [ AKHIR KONTEN MULTI-PAGE ]
    return files;
}

// --- Start Script ---
main().catch(err => {
    log.error(`Terjadi error: ${err.message}`);
    rl.close();
});
