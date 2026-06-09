import React, { useState } from 'react';
import { Button } from 'primereact/button';
import '../styles/Header.css';
import ConfirmToast from './ConfirmToast';
import { SplitButton } from 'primereact/splitbutton';
import PropTypes from 'prop-types';

const HeaderNew = ({ title, onSave, onCancel, showSave = true, showCancel = true, saveLabel = 'Save', loading = false, cancelToast = true, showExport = false, exportItems, onClick }) => {
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);

    return (
        <div className="card" style={{ background: 'var(--surface-card)', padding: '0.8rem', borderRadius: '10px', marginBottom: '1rem', position: 'sticky', top: 0, zIndex: 100, boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            {/* showRevoAppToast Confirm Delete Multiple */}
            {cancelToast ? (
                <ConfirmToast
                    onAccept={() => {
                        onCancel();
                        setShowCancelConfirm(false);
                    }}
                    onReject={() => {
                        setShowCancelConfirm(false);
                    }}
                    onHide={() => setShowCancelConfirm(false)}
                    headlineText="Konfirmasi"
                    subheadlineText="Apakah Anda yakin ingin kembali?"
                    showConfirm={showCancelConfirm}
                />
            ) : null}
            <div className="flex justify-content-between align-items-center">
                <div className="flex align-items-center">
                    {cancelToast ? (
                        <Button data-testid="back-button" icon="pi pi-arrow-left" className="p-button-rounded p-button-text" style={{ color: 'var(--primary-color)' }} onClick={() => setShowCancelConfirm(true)} disabled={loading} />
                    ) : (
                        <Button data-testid="back-button" icon="pi pi-arrow-left" className="p-button-rounded p-button-text" style={{ color: 'var(--primary-color)' }} onClick={onCancel} disabled={loading} />
                    )}
                    <h1 className="text-xl font-bold m-0" style={{ color: 'var(--primary-color)' }}>
                        {title}
                    </h1>
                </div>
                <div className="flex gap-2" style={{ transform: 'scale(0.8)' }}>
                    {showSave && <Button label={saveLabel} icon={saveLabel === 'Edit' ? 'pi pi-pencil' : 'pi pi-save'} severity="success" onClick={onSave} loading={loading} disabled={loading} />}
                    {showCancel && <Button label="Cancel" icon="pi pi-times" severity="danger" onClick={() => setShowCancelConfirm(true)} disabled={loading} />}
                    {showExport && (
                        <SplitButton
                            label="Export"
                            icon="pi pi-download"
                            dropdownIcon="pi pi-angle-down"
                            model={exportItems}
                            className="p-button-outlined"
                            onClick={onClick} // Default action ketika tombol utama diklik
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

HeaderNew.propTypes = {
    title: PropTypes.string,
    onSave: PropTypes.func,
    onCancel: PropTypes.func,
    showSave: PropTypes.bool,
    showCancel: PropTypes.bool,
    saveLabel: PropTypes.string,
    loading: PropTypes.bool,
    cancelToast: PropTypes.bool,
    showExport: PropTypes.bool,
    exportItems: PropTypes.array,
    onClick: PropTypes.func
};

export default HeaderNew;
