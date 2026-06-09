const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const inquirer = require('inquirer');

// --- UTILITIES (Fungsi Bantuan & Konfigurasi) ---
const log = {
    info: (msg) => console.log(chalk.cyan(msg)),
    success: (msg) => console.log(chalk.green(msg)),
    warning: (msg) => console.log(chalk.yellow(msg)),
    error: (msg) => console.error(chalk.red.bold(msg)),
    final: (msg) => console.log(chalk.green.bold.underline(msg)),
    header: (msg) => console.log(chalk.magenta.bold(msg)),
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
function camelToTitleCase(str) {
    const result = str.replace(/([A-Z])/g, ' $1');
    return result.charAt(0).toUpperCase() + result.slice(1);
}

/**
 * Menampilkan preview tabel di konsol.
 */
function displayTablePreview(fields) {
    if (fields.length === 0) return;

    const headers = fields.map(f => ` ${f.header} `);
    const widths = headers.map(h => h.length);

    let headerRow = '|';
    headers.forEach((header) => {
        headerRow += chalk.bold(header) + '|';
    });
    console.log(headerRow);

    let separatorRow = '|';
    widths.forEach(width => {
        separatorRow += '-'.repeat(width) + '|';
    });
    console.log(separatorRow);

    for (let i = 0; i < 3; i++) {
        let emptyRow = '|';
        widths.forEach(width => {
            emptyRow += ' '.repeat(width) + '|';
        });
        console.log(emptyRow);
    }
}


// --- MAIN SCRIPT EXECUTION ---
async function main() {
    log.header("\n--- Micro Frontend Entity Generator (Dinamis) ---");

    // [MODIFIED] Menambahkan petunjuk detail pada message
    const helpText = chalk.cyanBright(`
  CONTOH JIKA MFE kalian 'mfe-pegawai'
  
  routes yang terdaftar di
  > msp-revo-app/RemoteRoutes.js:
    { path: '/app/pegawai/*', ... },
 
  prefix url standalone yang terdaftar di
  > mfe-pegawai/.env:
    REACT_APP_ROUTE_PATH=/app/pegawai
  
  Maka Anda perlu isi: /app/pegawai/
  Prefix ini digunakan sebagai acuan navigasi.\n`);

    const initialAnswers = await inquirer.prompt([
        {
            type: 'input',
            name: 'entityName',
            message: 'Masukkan nama entitas baru (kebab-case):',
            default: 'master-produk',
            validate: (input) => {
                if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input)) {
                    return 'Format nama entitas tidak valid. Gunakan kebab-case (cth: master-produk).';
                }
                return true;
            },
        },
        {
            type: 'input',
            name: 'prefixRoutes',
            message: `Masukkan prefix routes:${helpText}: `,
            default: '/app/master/produk/',
            validate: (input) => {
                if (!input.startsWith('/') || !input.endsWith('/')) {
                    return 'Prefix harus diawali dan diakhiri dengan /';
                }
                return true;
            },
        },
        {
            type: 'list',
            name: 'templateType',
            message: 'Pilih tipe template untuk entitas:',
            choices: [
                { name: 'Single-Page (CRUD dalam satu tabel)', value: '1' },
                { name: 'Multi-Page (Halaman list dan form terpisah)', value: '2' },
            ],
        },
    ]);

    const fields = await getEntityFields();
    if (fields.length === 0) {
        log.error("Tidak ada field yang didefinisikan. Proses dibatalkan.");
        return;
    }

    log.info(`\nMembuat entitas '${initialAnswers.entityName}'...`);
    createEntity(initialAnswers.prefixRoutes, initialAnswers.entityName, initialAnswers.templateType, fields);
}

/**
 * Fungsi untuk mengumpulkan definisi field dari user dengan konfirmasi.
 */
async function getEntityFields() {
    let fields = [];
    let confirmed = false;

    while (!confirmed) {
        fields = []; // Reset fields di setiap awal iterasi
        log.header("\n--- Definisikan Field untuk Entitas ---");

        let continueAdding = true;
        while (continueAdding) {
            const fieldPrompts = [
                {
                    type: 'input',
                    name: 'name',
                    message: 'Nama Field (camelCase, tanpa spasi):',
                    validate: (input) => {
                        if (!input) return 'Nama field tidak boleh kosong.';
                        if (!/^[a-z]+[A-Za-z0-9]*$/.test(input) || /\s/.test(input)) {
                            return 'Format tidak valid. Gunakan camelCase tanpa spasi (cth: productName).';
                        }
                        return true;
                    },
                },
                {
                    type: 'input',
                    name: 'header',
                    message: (answers) => `Nama Header untuk '${answers.name}':`,
                    default: (answers) => camelToTitleCase(answers.name),
                },
                {
                    type: 'list',
                    name: 'type',
                    message: 'Tipe Data:',
                    choices: ['string', 'integer', 'boolean', 'dropdown'],
                },
                {
                    type: 'confirm',
                    name: 'required',
                    message: 'Wajib diisi (required)?',
                    default: true,
                },
            ];

            const fieldData = await inquirer.prompt(fieldPrompts);
            fields.push(fieldData);
            log.success(`Field '${fieldData.name}' ditambahkan.`);

            const { addMore } = await inquirer.prompt([{ type: 'confirm', name: 'addMore', message: 'Tambah field lagi?', default: true }]);
            continueAdding = addMore;
        }

        if (fields.length > 0) {
            log.header("\n--- Preview Konfigurasi Kolom ---");
            displayTablePreview(fields);

            const { isConfirmed } = await inquirer.prompt([{
                type: 'confirm',
                name: 'isConfirmed',
                message: 'Apakah konfigurasi di atas sudah benar?',
                default: true,
            }]);

            if (isConfirmed) {
                confirmed = true;
            } else {
                log.warning("\nBaik, mari kita ulangi konfigurasi dari awal.");
            }
        } else {
            confirmed = true; // Keluar jika tidak ada field yang ditambahkan
        }
    }

    log.info("-------------------------------------\n");
    return fields;
}


// --- CORE FUNCTIONS ---

function createEntity(prefixRoutes, kebabCaseName, templateType, fields) {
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
        ? getSinglePageTemplates(names, entityPath, fields)
        : getMultiPageTemplates(names, entityPath, prefixRoutes, fields);

    for (const [filePath, content] of Object.entries(filesToCreate)) {
        fs.writeFileSync(filePath, content.trimStart());
        log.success(`File dibuat: ${filePath}`);
    }

    updateProjectFiles(names);
}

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
        const lazyLoadMarker = "import { store } from './store';";
        const newLazyLoad = `const ${pascalCaseName}Routes = React.lazy(() => import('./entities/${kebabCaseName}'));`;
        if (!mainRoutesContent.includes(newLazyLoad)) {
            mainRoutesContent = mainRoutesContent.replace(lazyLoadMarker, `${lazyLoadMarker}\n\n${newLazyLoad}`);
        }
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

    // Update src/internal/App.jsx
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

const TemplateHelpers = {
    generateDummyDataObject: (fields) => {
        const dropdownFields = fields.filter(f => f.type === 'dropdown');
        const dropdownOptions = dropdownFields.map(field => {
            return `const DUMMY_${field.name.toUpperCase()}_OPTIONS = ['Opsi A', 'Opsi B', 'Opsi C'];`;
        }).join('\n');

        const dataFields = fields.map(field => {
            if (field.type === 'integer') return `${field.name}: Math.floor(Math.random() * 200) + 1`;
            if (field.type === 'boolean') return `${field.name}: Math.random() > 0.5`;
            if (field.type === 'dropdown') return `${field.name}: DUMMY_${field.name.toUpperCase()}_OPTIONS[i % DUMMY_${field.name.toUpperCase()}_OPTIONS.length]`;
            return `${field.name}: \`${field.header} \${i + 1}\``;
        }).join(',\n  ');

        return `${dropdownOptions}\n\nconst DUMMY_DATA = Array.from({ length: 125 }, (_, i) => ({\n  id: \`item-\${i + 1}\`,\n  rowVersion: 'v1',\n  ${dataFields}\n}));`;
    },
    generateDefaultValues: (fields) => {
        return fields.map(field => {
            if (field.type === 'integer') return `${field.name}: 0`;
            if (field.type === 'boolean') return `${field.name}: false`;
            return `${field.name}: ''`;
        }).join(',\n    ');
    },
    generateReduxFilters: (fields) => {
        return fields
            .filter(f => f.type === 'string' || f.type === 'boolean' || f.type === 'dropdown')
            .map(field => {
                if (field.type === 'boolean' || field.type === 'dropdown') return `'${field.name}': { value: null, matchMode: 'equals' }`;
                return `'${field.name}': { value: '', matchMode: 'contains' }`;
            }).join(',\n            ');
    },
    generateDropdownOptions: (fields) => {
        return fields
            .filter(f => f.type === 'dropdown')
            .map(field => `    const ${field.name}Options = ['Opsi A', 'Opsi B', 'Opsi C'];`)
            .join('\n');
    },
    generateSinglePageColumns: (fields) => {
        return fields.map((field, index) => {
            const isNumber = field.type === 'integer';
            const isBoolean = field.type === 'boolean';
            const isDropdown = field.type === 'dropdown';
            const requiredRule = field.required ? `required: '${field.header} is required.'` : '';
            const rules = requiredRule ? `rules={{ ${requiredRule} }}` : '';

            let editInput, newInput, bodyContent, filterConfig;
            const inputProps = `className={fieldState.invalid ? 'p-invalid' : ''}`;

            if (isBoolean) {
                editInput = `<InputSwitch {...field} checked={field.value} ${inputProps.replace('p-invalid', '')} />`;
                newInput = `<InputSwitch {...field} checked={field.value} ${index === 0 ? 'autoFocus' : ''} ${inputProps.replace('p-invalid', '')} />`;
                bodyContent = `<Tag severity={rowData.${field.name} ? 'success' : 'danger'} value={rowData.${field.name} ? 'Yes' : 'No'} />`;
                filterConfig = `filterType: "boolean", filter: true, filterMatchModeOptions: [{ label: 'Equals', value: 'equals' }, { label: 'Not Equals', value: 'notEquals' }]`;
            } else if (isNumber) {
                editInput = `<InputNumber {...field} onValueChange={(e) => field.onChange(e.value)} mode="decimal" showButtons min={0} ${inputProps} style={{ width: '100%' }} />`;
                newInput = `<InputNumber {...field} onValueChange={(e) => field.onChange(e.value)} mode="decimal" showButtons min={0} ${index === 0 ? 'autoFocus' : ''} ${inputProps} style={{ width: '100%' }}/>`;
                bodyContent = `rowData.${field.name}`;
                filterConfig = `filter: false`;
            } else if (isDropdown) {
                editInput = `<Dropdown {...field} options={${field.name}Options} ${inputProps} style={{ width: '100%' }} />`;
                newInput = `<Dropdown {...field} options={${field.name}Options} ${index === 0 ? 'autoFocus' : ''} ${inputProps} style={{ width: '100%' }} />`;
                bodyContent = `rowData.${field.name}`;
                filterConfig = `filter: true`;
            } else {
                editInput = `<InputText {...field} ${inputProps} style={{ width: '100%' }} />`;
                newInput = `<InputText {...field} ${index === 0 ? 'autoFocus' : ''} ${inputProps} style={{ width: '100%' }} />`;
                bodyContent = `rowData.${field.name}`;
                filterConfig = `filter: true`;
            }

            return `
        {
            field: '${field.name}', header: '${field.header}', sortable: true, ${filterConfig},
            body: (rowData) => (editMode && rowData.id === editingRow.id) ? (
                <Controller name="${field.name}" control={control} ${rules}
                    render={({ field, fieldState }) => (
                        <div>
                            ${editInput}
                            {getError('${field.name}')}
                        </div>
                    )}
                />
            ) : ${bodyContent},
            newform: createNewData ? (
                <Controller name="${field.name}" control={control} ${rules}
                    render={({ field, fieldState }) => (
                        <div>
                            ${newInput}
                            {getError('${field.name}')}
                        </div>
                    )}
                />
            ) : null,
        }`;
        }).join(',');
    },
    generateMultiPageColumns: (fields) => {
        return fields.map(field => {
            const isBoolean = field.type === 'boolean';
            const isDropdown = field.type === 'dropdown';
            let bodyTemplate = '';
            let filterConfig = 'filter: true';

            if (isBoolean) {
                bodyTemplate = `, body: (rowData) => <Tag severity={rowData.${field.name} ? 'success' : 'danger'} value={rowData.${field.name} ? 'Yes' : 'No'} />`;
                filterConfig = `filterType: "boolean", filter: true, filterMatchModeOptions: [{ label: 'Equals', value: 'equals' }, { label: 'Not Equals', value: 'notEquals' }]`;
            } else if (isDropdown) {
                filterConfig = `filter: true`; // Default text filter works for dropdowns
            } else if (field.type === 'integer') {
                filterConfig = `filter: false`;
            }

            return `{ field: '${field.name}', header: '${field.header}', sortable: true, ${filterConfig}${bodyTemplate} }`
        }).join(',\n        ');
    },
    generateMultiPageFormFields: (fields) => {
        return fields.map(field => {
            const isNumber = field.type === 'integer';
            const isBoolean = field.type === 'boolean';
            const isDropdown = field.type === 'dropdown';
            const requiredSpan = field.required ? ' <span className="text-red-500">*</span>' : '';
            const requiredRule = field.required ? `required: '${field.header} is required.'` : '';
            const rules = requiredRule ? `rules={{ ${requiredRule} }}` : '';

            const inputProps = `id={field.name} {...field} disabled={isViewMode} className={fieldState.invalid ? 'p-invalid' : ''}`;
            let inputComponent;

            if (isBoolean) {
                inputComponent = `<InputSwitch ${inputProps.replace('p-invalid', '')} checked={field.value} />`;
            } else if (isNumber) {
                inputComponent = `<InputNumber ${inputProps} onValueChange={(e) => field.onChange(e.value)} mode="decimal" showButtons min={0} />`;
            } else if (isDropdown) {
                inputComponent = `<Dropdown ${inputProps} options={${field.name}Options} />`;
            } else {
                inputComponent = `<InputText ${inputProps} />`;
            }

            return `
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="${field.name}">${field.header}${requiredSpan}</label>
                            <Controller name="${field.name}" control={control} ${rules}
                                render={({ field, fieldState }) => ${inputComponent}}
                            />
                            {errors.${field.name} && <small className="p-error">{errors.${field.name}.message}</small>}
                        </div>`;
        }).join('');
    }
};

function getSinglePageTemplates({ kebabCaseName, pascalCaseName, camelCaseName, titleCaseName }, entityPath, fields) {
    const files = {};
    const firstField = fields[0].name;
    const displayField = fields.find(f => f.type === 'string')?.name || firstField;
    const hasDropdown = fields.some(f => f.type === 'dropdown');

    files[path.join(entityPath, 'api', `dummyApi.js`)] = `
// Dummy data untuk ${titleCaseName}
${TemplateHelpers.generateDummyDataObject(fields)}

const createDummyApi = (entityName) => ({
  getAll: async (params) => {
    console.log(\`[DUMMY API] Fetching all '\${entityName}' with params:\`, params);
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
import { InputSwitch } from 'primereact/inputswitch';
${hasDropdown ? "import { Dropdown } from 'primereact/dropdown';" : ''}
import { Tag } from 'primereact/tag';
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

${TemplateHelpers.generateDropdownOptions(fields)}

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
        ${TemplateHelpers.generateSinglePageColumns(fields)}
    ], [control, errors, createNewData, editMode, editingRow, handleSubmit, handleCancelEditing, handleStartEditing, handleDeleteOneRow, onSaveSubmit]);

    return (
        <div className="${kebabCaseName}-page">
            <Header title="${titleCaseName}" showExportButton={false} showImportButton={false} showFilter={false} showSort={false} showNewButton={false} showSearch={false} />
            <div className="card" style={{ background: 'var(--surface-card)', padding: '0.8rem', borderRadius: '10px', marginBottom: '1rem' }}>
                <DataTableAdd
                    title="${titleCaseName} List"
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
    padding: 0.5rem 1rem;
}
`;
    files[path.join(entityPath, 'redux', `${camelCaseName}.reducer.js`)] = `
import { createSlice } from '@reduxjs/toolkit';
import { getData, addData, updateData, deleteData } from './${camelCaseName}.thunks';

const initialState = {
    items: [], loading: false, error: null, totalRecords: 0,
    lazyState: {
        first: 0, rows: 10, page: 1,
        sortField: null, sortOrder: null,
        filters: {
            ${TemplateHelpers.generateReduxFilters(fields)}
        }
    }
};

const ${camelCaseName}Slice = createSlice({
    name: '${camelCaseName}',
    initialState,
    reducers: {
        setLazyState: (state, action) => { state.lazyState = action.payload; },
        resetLazyState: (state) => { state.lazyState = initialState.lazyState; }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getData.pending, (state) => { state.loading = true; })
            .addCase(getData.fulfilled, (state, action) => {
                state.loading = false;
                state.items = action.payload.result;
                state.totalRecords = action.payload.totalRecords;
            })
            .addMatcher(
                (action) => [getData.rejected, addData.rejected, updateData.rejected, deleteData.rejected].includes(action.type),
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
export const addData = createAsyncThunk('${camelCaseName}/create', async (data, { rejectWithValue }) => {
    try { return await ${camelCaseName}Api.create(data); } catch (e) { return rejectWithValue(e.message); }
});
export const updateData = createAsyncThunk('${camelCaseName}/update', async ({ id, data }, { rejectWithValue }) => {
    try { return await ${camelCaseName}Api.update(id, data); } catch (e) { return rejectWithValue(e.message); }
});
export const deleteData = createAsyncThunk('${camelCaseName}/delete', async (ids, { rejectWithValue }) => {
    try { return await ${camelCaseName}Api.delete(ids); } catch (e) { return rejectWithValue(e.message); }
});
`;
    files[path.join(entityPath, 'hooks', `use${pascalCaseName}.js`)] = `
import { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { useRevoAppContext } from '@revoapp/revoapp';
import { addData, deleteData, getData, updateData } from '../redux/${camelCaseName}.thunks';
import { setLazyState, resetLazyState } from '../redux/${camelCaseName}.reducer';
import { multipleDeleteMessage } from '../../../shared/services/multipleDeleteMessage';

const defaultValues = {
    ${TemplateHelpers.generateDefaultValues(fields)}
};

export const use${pascalCaseName} = () => {
    const dispatch = useDispatch();
    const { showRevoAppToast, showRevoConfirmDialog } = useRevoAppContext();
    const { items, loading, totalRecords, lazyState } = useSelector((state) => state.${camelCaseName});

    const [selectedItems, setSelectedItems] = useState([]);
    const [createNewData, setCreateNewData] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [editingRow, setEditingRow] = useState(null);

    const { control, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues });

    const loadData = useCallback(() => { dispatch(getData(lazyState)); }, [dispatch, lazyState]);

    useEffect(() => { dispatch(resetLazyState()); }, [dispatch]);
    useEffect(() => { loadData(); }, [lazyState, loadData]);

    const resetFormAndState = () => {
        reset(defaultValues);
        setCreateNewData(false); setEditMode(false); setEditingRow(null);
    };

    const onSaveSubmit = async (formData) => {
        const action = editMode ? updateData({ id: editingRow.id, data: { ...editingRow, ...formData } }) : addData(formData);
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
        setCreateNewData(isNew); setEditMode(false); setEditingRow(null);
        reset(defaultValues);
        if (isNew && lazyState.first !== 0) {
            dispatch(setLazyState({ ...lazyState, first: 0, page: 1 }));
        }
    };

    const handleStartEditing = (rowData) => {
        setEditMode(true); setEditingRow(rowData); setCreateNewData(false);
        reset(rowData);
    };

    const handleCancelEditing = () => { resetFormAndState(); };

    const handleDeleteOneRow = (data) => {
        showRevoConfirmDialog(
            'Confirm Deletion',
            \`Are you sure you want to delete "\${data.${displayField}}"?\`,
            () => handleDelete([data.id])
        );
    };

    const handleDeleteBulkRows = () => {
        showRevoConfirmDialog(
            'Confirm Bulk Deletion',
            multipleDeleteMessage(selectedItems, '${displayField}', '${titleCaseName}'),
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

function getMultiPageTemplates({ kebabCaseName, pascalCaseName, camelCaseName, titleCaseName }, entityPath, prefixRoutes, fields) {
    const files = {};
    const firstField = fields[0].name;
    const displayField = fields.find(f => f.type === 'string')?.name || firstField;
    const hasDropdown = fields.some(f => f.type === 'dropdown');

    files[path.join(entityPath, 'api', `dummyApi.js`)] = `
// Dummy data untuk ${titleCaseName}
${TemplateHelpers.generateDummyDataObject(fields)}

const createDummyApi = (entityName) => ({
  getAll: async (params) => {
    console.log(\`[DUMMY API] Fetching all '\${entityName}' with params:\`, params);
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
    const newItem = { id: \`item-\${Date.now()}\`, ...data, rowVersion: 'v1' };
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
        ${TemplateHelpers.generateMultiPageColumns(fields)}
    ], [handleNavigate, prepareSingleDelete]);

    return (
        <div className="${kebabCaseName}-page">
            <Header title="${titleCaseName}" onNew={() => handleNavigate('new')} showExportButton={false} showImportButton={false} showFilter={false} showSort={false} showSearch={false} />
            {itemToDelete && <ConfirmToast showConfirm={!!itemToDelete} onAccept={confirmDelete} onReject={() => setItemToDelete(null)} headlineText="Konfirmasi Hapus" subheadlineText={itemToDelete.message} />}
            <div className="card" style={{ background: 'var(--surface-card)', padding: '0.8rem', borderRadius: '10px', marginBottom: '1rem' }}>
                <DataTableAdd
                    title="Daftar ${titleCaseName}"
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
import { InputNumber } from 'primereact/inputnumber';
import { InputSwitch } from 'primereact/inputswitch';
${hasDropdown ? "import { Dropdown } from 'primereact/dropdown';" : ''}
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
${TemplateHelpers.generateDropdownOptions(fields)}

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
                        ${TemplateHelpers.generateMultiPageFormFields(fields)}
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
        first: 0, rows: 10, page: 1, 
        sortField: null, sortOrder: null, 
        filters: { ${TemplateHelpers.generateReduxFilters(fields)} } 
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
    const { showRevoAppToast } = useRevoAppContext();
    const { items, loading, totalRecords, lazyState } = useSelector((state) => state.${camelCaseName});
    const [selectedItems, setSelectedItems] = useState([]);
    const [itemToDelete, setItemToDelete] = useState(null);

    useEffect(() => { dispatch(resetLazyState()); }, [dispatch]);
    useEffect(() => { dispatch(getData(lazyState)); }, [lazyState, dispatch]);

    const onPage = (e) => dispatch(setLazyState({ ...lazyState, first: e.first, rows: e.rows, page: e.page + 1 }));
    const onSort = (e) => dispatch(setLazyState({ ...lazyState, sortField: e.sortField, sortOrder: e.sortOrder === 1 ? 'asc' : 'desc' }));
    const onFilter = (e) => dispatch(setLazyState({ ...lazyState, first: 0, page: 1, filters: e.filters }));

    const handleNavigate = (path) => navigate(path);
    const prepareSingleDelete = (item) => setItemToDelete({ items: [item], message: \`Yakin ingin menghapus \${item.${displayField}}?\` });
    const prepareBulkDelete = () => setItemToDelete({ items: selectedItems, message: multipleDeleteMessage(selectedItems, '${displayField}', '${titleCaseName}') });
    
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

const defaultValues = {
    id: '', rowVersion: '',
    ${TemplateHelpers.generateDefaultValues(fields)}
};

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

    const { control, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues });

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
            delete payload.id;
            const action = mode === 'edit' ? updateData({ id, data: payload }) : createData(payload);
            await dispatch(action).unwrap();
            showRevoAppToast('success', 'Berhasil', \`Data berhasil \${mode === 'edit' ? 'diperbarui' : 'dibuat'}\`);
            navigate(\`${prefixRoutes}${kebabCaseName}\`);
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
            navigate(\`${prefixRoutes}${kebabCaseName}\`);
        } catch (error) { showRevoAppToast('error', 'Error', 'Gagal menghapus data'); }
        finally { setLoadingDelete(false); }
    };

    const handleNavigateBack = () => navigate(\`${prefixRoutes}${kebabCaseName}\`);
    const handleNavigateToEdit = () => navigate(\`${prefixRoutes}${kebabCaseName}/edit/\${id}\`);

    return {
        pageTitle, control, errors, loading, loadingSubmit, loadingDelete,
        handleSubmit: handleSubmit(onSubmit), handleDelete, handleNavigateBack, handleNavigateToEdit,
        showCancel, setShowCancel, showDeleteConfirm, setShowDeleteConfirm,
    };
};
`;
    return files;
}

// --- Start Script ---
main().catch(err => {
    log.error(err);
});
