import React, { useState, useEffect, useCallback } from 'react';
import Header from '../../../shared/components/Header';
import { useRevoAppContext } from '@revoapp/revoapp';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Card } from 'primereact/card';
import { Checkbox } from 'primereact/checkbox';
import { Chip } from 'primereact/chip';

const CHANNEL_NAME = 'mfe_todo_channel';
const EVENT_TYPES = {
    CREATED: 'event.mfe-sample.demo.todo-created',
    UPDATED: 'event.mfe-sample.demo.todo-updated',
    DELETED: 'event.mfe-sample.demo.todo-deleted',
};

// --- PERBAIKAN 1: Ekstrak logika state ke dalam helper functions ---
// Fungsi-fungsi ini murni (pure), hanya menerima state dan data, lalu mengembalikan state baru.
const addTask = (tasks, newTask) => [...tasks, newTask];
const toggleTask = (tasks, updatedTask) => tasks.map(task => (task.id === updatedTask.id ? updatedTask : task));
const deleteTask = (tasks, deletedId) => tasks.filter(task => task.id !== deletedId);


const MultiTabDemo = () => {
    const { showRevoAppToast } = useRevoAppContext();
    const [tabId] = useState(() => `Tab-${Math.random().toString(36).substring(2, 9)}`);
    const [inputValue, setInputValue] = useState('');
    const [tasks, setTasks] = useState([
        { id: 1, text: 'Pelajari Header Grouping DataTableAdd', completed: true },
        { id: 2, text: 'Implementasi Multi-Tab Sync', completed: false },
    ]);

    const sendBroadcast = useCallback((type, payload) => {
        const broadcast = new BroadcastChannel(CHANNEL_NAME);
        broadcast.postMessage({ type, payload: { ...payload, sourceTabId: tabId } });
        broadcast.close();
    }, [tabId]);

    useEffect(() => {
        const broadcast = new BroadcastChannel(CHANNEL_NAME);
        const handleMessage = (event) => {
            const { type, payload } = event.data;
            if (payload.sourceTabId === tabId) return;

            switch (type) {
                case EVENT_TYPES.CREATED:
                    // Gunakan helper function
                    setTasks(prevTasks => addTask(prevTasks, payload.task));
                    showRevoAppToast('info', 'Sinkronisasi', `Tugas baru "${payload.task.text}" ditambahkan.`);
                    break;
                case EVENT_TYPES.UPDATED:
                    // Gunakan helper function
                    setTasks(prevTasks => toggleTask(prevTasks, payload.task));
                    showRevoAppToast('info', 'Sinkronisasi', `Status tugas "${payload.task.text}" diubah.`);
                    break;
                case EVENT_TYPES.DELETED:
                    // Gunakan helper function
                    setTasks(prevTasks => deleteTask(prevTasks, payload.id));
                    showRevoAppToast('warn', 'Sinkronisasi', `Tugas dihapus dari tab lain.`);
                    break;
                default:
                    break;
            }
        };

        broadcast.addEventListener('message', handleMessage);
        return () => {
            broadcast.removeEventListener('message', handleMessage);
            broadcast.close();
        };
    }, [showRevoAppToast, tabId]);

    // --- PERBAIKAN 2: Sederhanakan state setters dengan memanggil helper functions ---
    const handleAddTask = () => {
        if (!inputValue.trim()) return;
        const newTask = { id: Date.now(), text: inputValue, completed: false };
        // Sekarang kedalaman hanya 3 level: MultiTabDemo -> handleAddTask -> setTasks callback
        setTasks(prevTasks => addTask(prevTasks, newTask));
        sendBroadcast(EVENT_TYPES.CREATED, { task: newTask });
        setInputValue('');
    };

    const handleToggleTask = (taskToUpdate) => {
        const updatedTask = { ...taskToUpdate, completed: !taskToUpdate.completed };
        // Sekarang kedalaman hanya 3 level: MultiTabDemo -> handleToggleTask -> setTasks callback
        setTasks(prevTasks => toggleTask(prevTasks, updatedTask));
        sendBroadcast(EVENT_TYPES.UPDATED, { task: updatedTask });
    };

    const handleDeleteTask = (idToDelete) => {
        // Sekarang kedalaman hanya 3 level: MultiTabDemo -> handleDeleteTask -> setTasks callback
        setTasks(prevTasks => deleteTask(prevTasks, idToDelete));
        sendBroadcast(EVENT_TYPES.DELETED, { id: idToDelete });
    };

    return (
        <>
            <Header title="Contoh CRUD Multi-Tab: To-Do List" showNewButton={false} showSearch={false} showFilter={false} showExportButton={false}/>
            <Card>
                <div className="flex justify-content-between align-items-center">
                    <p>Aksi CRUD di tab ini akan tersinkronisasi ke tab lain yang membuka halaman ini.</p>
                    <Chip label={`ID Tab Ini: ${tabId}`} icon="pi pi-desktop" />
                </div>

                <div className="p-inputgroup mt-4">
                    <InputText
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Ketik tugas baru..."
                        onKeyUp={(e) => e.key === 'Enter' && handleAddTask()}
                    />
                    <Button label="Tambah Tugas" icon="pi pi-plus" onClick={handleAddTask} />
                </div>

                <div className="flex flex-column gap-3 mt-4" style={{ minHeight: '200px', maxHeight: '400px', overflowY: 'auto' }}>
                    {tasks.map((task) => (
                        <div key={task.id} className="flex align-items-center p-3 border-1 border-gray-200 border-round">
                            <Checkbox inputId={`task-${task.id}`} checked={task.completed} onChange={() => handleToggleTask(task)} />
                            <label
                                htmlFor={`task-${task.id}`}
                                className={`ml-3 flex-grow-1 ${task.completed ? 'line-through text-gray-500' : ''}`}
                            >
                                {task.text}
                            </label>
                            <Button icon="pi pi-trash" severity="danger" rounded text onClick={() => handleDeleteTask(task.id)} />
                        </div>
                    ))}
                    {tasks.length === 0 && <p className="text-center text-gray-500">Tidak ada tugas. Silakan tambahkan satu!</p>}
                </div>
            </Card>
        </>
    );
};

export default MultiTabDemo;