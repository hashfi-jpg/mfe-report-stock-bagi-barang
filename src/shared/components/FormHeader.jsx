import React from 'react';
import PropTypes from 'prop-types';
import { Button } from 'primereact/button';

const FormHeader = ({ title, mode, loadingSubmit, loadingDelete, onBack, onSave, onCancel, onEdit, onDelete }) => {
    return (
        <div
            className="card surface-card"
            style={{
                padding: '0.8rem',
                borderRadius: '10px',
                marginBottom: '1rem',
                position: 'sticky',
                top: 0,
                zIndex: 100,
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}
        >
            <div className="flex justify-content-between align-items-center">
                <div className="flex gap-3 align-items-center">
                    <Button icon="pi pi-arrow-left" rounded text aria-label="Back" onClick={onBack} />
                    <h1 className="text-xl font-bold m-0" style={{ color: 'var(--primary-color)' }}>
                        {title}
                    </h1>
                </div>
                <div className="flex gap-2" style={{ transform: 'scale(0.8)' }}>
                    {mode === 'view' ? (
                        <>
                            <Button label="Edit" icon="pi pi-pencil" severity="help" onClick={onEdit} />
                            <Button label="Delete" icon="pi pi-trash" severity="danger" loading={loadingDelete} onClick={onDelete} />
                        </>
                    ) : (
                        <>
                            <Button label="Save" icon="pi pi-save" severity="success" loading={loadingSubmit} onClick={onSave} />
                            <Button label="Cancel" icon="pi pi-times" severity="danger" onClick={onCancel} />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

FormHeader.propTypes = {
    title: PropTypes.string.isRequired,
    mode: PropTypes.string.isRequired,
    loadingSubmit: PropTypes.bool,
    loadingDelete: PropTypes.bool,
    onBack: PropTypes.func.isRequired,
    onSave: PropTypes.func.isRequired,
    onCancel: PropTypes.func.isRequired,
    onEdit: PropTypes.func.isRequired,
    onDelete: PropTypes.func.isRequired
};

export default FormHeader;
