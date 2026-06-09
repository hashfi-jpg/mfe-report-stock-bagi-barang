import React, { useState, useEffect } from 'react';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Toast } from 'primereact/toast';

const LocalStorageEditorDialog = () => {
    const [visible, setVisible] = useState(false);
    const [localData, setLocalData] = useState([]);
    const [newKey, setNewKey] = useState('');
    const [newValue, setNewValue] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const toast = React.useRef(null);

    useEffect(() => {
        if (visible) loadLocalStorage();
    }, [visible]);

    const loadLocalStorage = () => {
        const data = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            const value = localStorage.getItem(key);
            data.push({ key, value });
        }
        setLocalData(data);
    };

    const handleSave = (key, newValue) => {
        try {
            localStorage.setItem(key, newValue);
            showToast('success', 'Saved', `Key "${key}" updated`);
            loadLocalStorage();
        } catch (e) {
            showToast('error', 'Failed', e.message);
        }
    };

    const handleDelete = (key) => {
        localStorage.removeItem(key);
        showToast('warn', 'Deleted', `Key "${key}" removed`);
        loadLocalStorage();
    };

    const handleAdd = () => {
        if (!newKey) return;
        localStorage.setItem(newKey, newValue);
        setNewKey('');
        setNewValue('');
        showToast('success', 'Added', `Key "${newKey}" added`);
        loadLocalStorage();
    };

    const showToast = (severity, summary, detail) => {
        toast.current?.show({ severity, summary, detail, life: 2000 });
    };

    // Filter berdasarkan search
    const filteredData = localData.filter(({ key }) =>
        key.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <>
            <Toast ref={toast} />
            <Button
                label="Edit LocalStorage"
                icon="pi pi-cog"
                className="p-button-sm"
                onClick={() => setVisible(true)}
            />

            <Dialog
                header="LocalStorage Editor"
                visible={visible}
                onHide={() => setVisible(false)}
                style={{ width: '50vw' }}
                breakpoints={{ '960px': '90vw' }}
            >
                {/* Add section */}
                <div className="mb-4">
                    <h5>Add New Key</h5>
                    <div className="flex gap-2 mb-3">
                        <InputText
                            placeholder="Key"
                            value={newKey}
                            onChange={(e) => setNewKey(e.target.value)}
                        />
                        <InputText
                            placeholder="Value"
                            value={newValue}
                            onChange={(e) => setNewValue(e.target.value)}
                        />
                        <Button label="Add" onClick={handleAdd} />
                    </div>
                </div>

                {/* Search section */}
                <div className="mb-4">
                    <h5>Search</h5>
                    <InputText
                        placeholder="Search key..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full"
                    />
                </div>

                {/* List section */}
                <div>
                    <h5>Stored Keys</h5>
                    {filteredData.length > 0 ? (
                        filteredData.map(({ key, value }) => (
                            <div key={key} className="mb-3 border p-2 rounded">
                                <div className="flex justify-between items-center mb-1">
                                    <strong>{key}</strong>
                                    <Button
                                        icon="pi pi-trash"
                                        className="p-button-text p-button-danger"
                                        onClick={() => handleDelete(key)}
                                    />
                                </div>
                                <InputTextarea
                                    value={value}
                                    onChange={(e) => handleSave(key, e.target.value)}
                                    onBlur={(e) => handleSave(key, e.target.value)}
                                    rows={2}
                                    className="w-full"
                                />
                            </div>
                        ))
                    ) : (
                        <p className="text-gray-400">No matching keys found.</p>
                    )}
                </div>
            </Dialog>
        </>
    );
};

export default LocalStorageEditorDialog;
