import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { SplitButton } from 'primereact/splitbutton';
import { useRevoAppContext } from '@revoapp/revoapp';
import LabelRequired from '../../../shared/components/LabelRequired';
import { getData } from '../redux/ReportStockBagiBarang.thunks';
import { useReportStockBagiBarang } from '../hooks/useReportStockBagiBarang';
import PdfPreviewCard from '../../../shared/components/PdfPreviewCard';
import '../style/styles.css';

const LandingReportStockBagiBarang = () => {
    const {
        items, loading, totalRecords, lazyState, selectedItems, createNewData, editMode, editingRow,
        control, errors, handleSubmit,
        setSelectedItems, handleStartNew, onSaveSubmit, handleCancelEditing, handleDeleteBulkRows,
        handleStartEditing, handleDeleteOneRow, onPage, onSort, onFilter, handleExportReport
    } = useReportStockBagiBarang();



     const dispatch = useDispatch();
    const { showRevoAppToast } = useRevoAppContext();
    const CalendarIcon = () => <i className="pi pi-calendar" />;

    const [tanggalAwal, setTanggalAwal] = useState(null);
    const [tanggalAkhir, setTanggalAkhir] = useState(null);

    const [pdfPreviewUrl, setPdfPreviewUrl] = useState(null);
    const [showPreview, setShowPreview] = useState(false);
    const [loadingReport, setLoadingReport] = useState(false);

    useEffect(() => {

        return () => {
            if (pdfPreviewUrl) {
                URL.revokeObjectURL(pdfPreviewUrl);
            }
        };
    }, [dispatch, pdfPreviewUrl]);


    const onPreviewClick = async () => {
        setShowPreview(true);
        setLoadingReport(true);
        setPdfPreviewUrl(null);

        try {
            const generatedUrl = await handleExportReport({
                tanggalAwal, tanggalAkhir,
                formatType: 'pdf', isPreview: true
            });

            if (generatedUrl) {
                setPdfPreviewUrl(generatedUrl);
                showRevoAppToast('success', 'Success', 'PDF preview loaded successfully');
            } else {
                setShowPreview(false);
            }
        } catch (error) {
            setShowPreview(false);
            console.error('Preview error details:', error);
            showRevoAppToast('error', 'Error', error?.message || 'Failed to generate PDF preview');
        } finally {
            setLoadingReport(false);
        }
    };

    const exportItems = [
        {
            label: 'Export to PDF',
            icon: 'pi pi-file-pdf',
            command: () => handleExportReport({ tanggalAwal, tanggalAkhir, formatType: 'pdf', isPreview: false })
        },
        {
            label: 'Export to Excel',
            icon: 'pi pi-file-excel',
            command: () => handleExportReport({ tanggalAwal, tanggalAkhir, formatType: 'xlsx', isPreview: false })
        },
        {
            label: 'Export to CSV',
            icon: 'pi pi-align-justify',
            command: () => handleExportReport({ tanggalAwal, tanggalAkhir, formatType: 'csv', isPreview: false })
        }
    ];

    return (
        <div className="inquiries-isi-nama-page">
            <div
                className="card surface-card"
                style={{
                    padding: '0.8rem',
                    borderRadius: '10px',
                    marginBottom: '1rem',
                    position: 'sticky',
                    top: 0,
                    zIndex: 100,
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                }}
            >
                <div className="flex justify-content-between align-items-center">
                    <h1
                        className="text-xl font-bold m-0"
                        style={{ color: 'var(--primary-color)' }}
                    >
                        Inquiries Isi Nama
                    </h1>
                </div>
            </div>

            <div
                className="card"
                style={{ background: 'var(--surface-card)', padding: '1.5rem', borderRadius: '10px', marginBottom: '1rem' }}
            >
                <div className="grid">
                    <div className="col-12 md:col-3">
                        <div className="field">
                            <div className="flex align-items-center mb-2">
                                <label htmlFor="tanggalAwal" className="m-0 mr-1">
                                    Tanggal Ambil (Awal)
                                </label>
                                {/* <LabelRequired /> */}
                            </div>
                            <Calendar
                                id="tanggalAwal"
                                icon={CalendarIcon}
                                value={tanggalAwal}
                                onChange={(e) => setTanggalAwal(e.value)}
                                showIcon
                                dateFormat="dd/mm/yy"
                                placeholder="Select date"
                                className="w-full"
                            />
                        </div>
                    </div>

                    <div className="col-12 md:col-3">
                        <div className="field">
                            <div className="flex align-items-center mb-2">
                                <label htmlFor="tanggalAkhir" className="m-0 mr-1">
                                    Tanggal Ambil (Akhir)
                                </label>
                                {/* <LabelRequired /> */}
                            </div>
                            <Calendar
                                id="tanggalAkhir"
                                icon={CalendarIcon}
                                value={tanggalAkhir}
                                onChange={(e) => setTanggalAkhir(e.value)}
                                showIcon
                                dateFormat="dd/mm/yy"
                                placeholder="Select date"
                                className="w-full"
                            />
                        </div>
                    </div>

                    <div className="col-12 md:col-3 flex align-items-end">
                        <div className="field w-full">
                            <SplitButton
                                label="View Report"
                                icon="pi pi-eye"
                                dropdownIcon="pi pi-angle-down"
                                onClick={onPreviewClick}
                                model={exportItems}
                                disabled={!tanggalAwal || !tanggalAkhir || loadingReport}
                                style={{ width: '100%' }}
                                pt={{
                                    button: { style: { backgroundColor: '#f97316', borderColor: '#f97316' } },
                                    menuButton: { style: { backgroundColor: '#f97316', borderColor: '#f97316' } }
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>
            {showPreview && (
                <PdfPreviewCard 
                    url={pdfPreviewUrl} 
                    loading={loadingReport} 
                    onClose={() => {
                        setPdfPreviewUrl(null);
                        setShowPreview(false); 
                    }} 
                />
            )}
        </div>
    );
};
export default LandingReportStockBagiBarang;
