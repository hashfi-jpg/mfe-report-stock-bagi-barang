import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { useParams } from 'react-router-dom';
import { Controller } from 'react-hook-form';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Dropdown } from 'primereact/dropdown';
import { Calendar } from 'primereact/calendar';
import LoadingBlur from '../../../shared/components/LoadingBlur';
import ConfirmToast from '../../../shared/components/ConfirmToast';
import { useFormDivision } from '../hooks/useFormDivision';
import TabMenu from '../../../shared/components/TabMenu';
import KantorTable from '../components/KantorTable';
import FormHeader from '../../../shared/components/FormHeader';
import '../style/styles.css';

const DivisionForm = ({ mode }) => {
    // State untuk mengontrol tab mana yang aktif
    const [activeIndex, setActiveIndex] = useState(0);

    const { id } = useParams();
    const {
        pageTitle,
        control,
        errors,
        kantorInMemory,
        setKantorInMemory,
        loading,
        loadingSubmit,
        loadingDelete,
        handleDelete,
        handleNavigateBack,
        handleNavigateToEdit,
        handleSubmit,
        showCancel,
        setShowCancel,
        showDeleteConfirm,
        setShowDeleteConfirm,
    } = useFormDivision({ mode, id, setActiveIndex });

    const isViewMode = mode === 'view';
    const statusOptions = ['Aktif', 'Tidak Aktif'];

    const divisionFormContent = (
        <div className="card" style={{ background: 'var(--surface-card)', padding: '2rem', borderRadius: '10px' }}>
            <div className="relative">
                <LoadingBlur loading={loading} />
                <form onSubmit={handleSubmit} className="p-fluid">
                    <div className="grid p-fluid">
                        {/* ... semua field input form divisi ... */}
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="kode">
                                Kode Divisi <span className="text-red-500">*</span>
                            </label>
                            <Controller
                                name="kode"
                                control={control}
                                rules={{
                                    required: 'Kode Divisi wajib diisi.',
                                    minLength: { value: 3, message: 'Kode minimal 3 karakter.' },
                                    maxLength: { value: 10, message: 'Kode maksimal 10 karakter.' }
                                }}
                                render={({ field, fieldState }) => <InputText id={field.name} {...field} disabled={mode !== 'create'} className={fieldState.invalid ? 'p-invalid' : ''} />}
                            />
                            {errors.kode && <small className="p-error">{errors.kode.message}</small>}
                        </div>
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="nama">
                                Nama Divisi <span className="text-red-500">*</span>
                            </label>
                            <Controller
                                name="nama"
                                control={control}
                                rules={{
                                    required: 'Nama Divisi wajib diisi.',
                                    maxLength: { value: 50, message: 'Nama maksimal 50 karakter.' }
                                }}
                                render={({ field, fieldState }) => <InputText id={field.name} {...field} disabled={isViewMode} className={fieldState.invalid ? 'p-invalid' : ''} />}
                            />
                            {errors.nama && <small className="p-error">{errors.nama.message}</small>}
                        </div>
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="kepalaDivisi">Kepala Divisi</label>
                            <Controller name="kepalaDivisi" control={control} render={({ field }) => <InputText id={field.name} {...field} disabled={isViewMode} />} />
                        </div>
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="lokasiKantor">Lokasi Kantor</label>
                            <Controller name="lokasiKantor" control={control} render={({ field }) => <InputText id={field.name} {...field} disabled={isViewMode} />} />
                        </div>
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="tanggalDidirikan">Tanggal Didirikan</label>
                            <Controller name="tanggalDidirikan" control={control} render={({ field }) => <Calendar id={field.name} value={field.value} onChange={(e) => field.onChange(e.value)} disabled={isViewMode} showIcon />} />
                        </div>
                        <div className="col-12 md:col-6 field">
                            <label htmlFor="status">Status</label>
                            <Controller name="status" control={control} render={({ field }) => <Dropdown id={field.name} value={field.value} options={statusOptions} onChange={(e) => field.onChange(e.value)} disabled={isViewMode} />} />
                        </div>
                        <div className="col-12 field">
                            <label htmlFor="deskripsi">Deskripsi</label>
                            <Controller name="deskripsi" control={control} render={({ field }) => <InputTextarea id={field.name} {...field} disabled={isViewMode} rows={4} />} />
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );

    const tabs = [
        { header: 'Data Division', content: divisionFormContent },
        {
            header: 'Data Kantor',
            content: <KantorTable divisionId={id} isViewMode={isViewMode} useMemoryMode={mode === 'create'} memoryData={kantorInMemory} setKantorInMemory={setKantorInMemory} />
        }
    ];

    return (
        <>
            <FormHeader
                title={pageTitle}
                mode={mode}
                loadingSubmit={loadingSubmit}
                loadingDelete={loadingDelete}
                onBack={handleNavigateBack}
                onSave={handleSubmit}
                onCancel={() => setShowCancel(true)}
                onEdit={handleNavigateToEdit}
                onDelete={() => setShowDeleteConfirm(true)}
            />
            <ConfirmToast showConfirm={showCancel} onAccept={handleNavigateBack} onReject={() => setShowCancel(false)} headlineText="Konfirmasi" subheadlineText="Yakin ingin membatalkan?" />
            <ConfirmToast showConfirm={showDeleteConfirm} onAccept={handleDelete} onReject={() => setShowDeleteConfirm(false)} headlineText="Konfirmasi Hapus" subheadlineText="Yakin ingin menghapus data ini?" />

            <TabMenu activeIndex={activeIndex} onTabChange={(e) => setActiveIndex(e.index)} tabs={tabs} />
        </>
    );
};

DivisionForm.propTypes = { mode: PropTypes.string.isRequired };
export default DivisionForm;
