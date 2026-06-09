import React, { useEffect, useState, useCallback } from 'react';
import { Dropdown } from 'primereact/dropdown';
import { useRevoAppContext } from '@revoapp/revoapp';
import { fetchUserSetings } from './headerService';
import PropTypes from 'prop-types';

// Style untuk dropdown label putih
const dropdownStyle = `
.p-dropdown-label-white .p-dropdown-label {
    color: white !important;
}
.p-dropdown-header {
    background-color: rgba(255,255,255,0.4) !important;
    width: 100%;
    max-width: 100%;
}
.p-dropdown-header .p-dropdown {
    width: 100% !important;
}

`;

const HeaderInject = ({ reloadPage=false }) => {
    const { showRevoAppToast, showRevoConfirmDialog } = useRevoAppContext();
    const [listCabang, setListCabang] = useState([]);
    const [selectedCabang, setSelectedCabang] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch cabang data dan setup initial value
    useEffect(() => {
        const getMaindealers = async () => {
            try {
                setIsLoading(true);
                const response = await fetchUserSetings();

                if (response.length > 0) {
                    // Format data untuk dropdown
                    const formattedCabang = response.map((item) => ({
                        ...item,
                        label: item.label,
                        value: item.id
                    }));
                    setListCabang(formattedCabang);

                    // Get saved cabang from localStorage
                    const savedCabangId = localStorage.getItem('Selected-Cabang');

                    if (savedCabangId) {
                        const found = formattedCabang.find((item) => parseInt(item.value) === parseInt(savedCabangId));
                        if (found) {
                            console.log('found', found);
                            setSelectedCabang(found.value);
                        } else {
                            console.log('found1');
                            // Jika saved ID tidak ditemukan, gunakan default
                            const defaultData = formattedCabang[0];
                            setSelectedCabang(defaultData.value);
                            updateCabangData(defaultData);
                        }
                    } else {
                        // Set default value jika tidak ada di localStorage
                        const defaultData = formattedCabang[0];
                        setSelectedCabang(defaultData.value);
                        updateCabangData(defaultData);
                    }
                }
            } catch (error) {
                console.error('Error saat mengambil cabang:', error);
                showRevoAppToast('error', 'Error', 'Gagal mengambil data cabang');
            } finally {
                setIsLoading(false);
            }
        };
        getMaindealers();
    }, []);

    const updateCabangData = useCallback((cabang) => {
        if (!cabang) return;
        localStorage.setItem('Selected-Cabang', cabang.value);
        localStorage.setItem('Company-ID', cabang.ucompanyid);
        localStorage.setItem('Maindealer-ID', cabang.maindealerid);
        localStorage.setItem('Category-ID', cabang.categorycodeid);
        localStorage.setItem('Site-ID', cabang.siteid);
    }, []);

    // Multi-Tab Sender
    const sendBroadcastChangeCabang = (type, payload = {}) => {
        const broadcast = new BroadcastChannel('mfe_sample_channel');
        broadcast.postMessage({ type, payload: { ...payload, sourceTabId:  sessionStorage.getItem('tab-id') } });
        broadcast.close();
    };

    const backToLandingPage = () => {
        const currentPath = window.location.hash;
        const tipeHalaman = ['/new', '/edit/', '/view/']; // Tambahkan sesuai validasi url nya
        const matchedType = tipeHalaman.find((hal) => currentPath.includes(hal));
        if (matchedType) {
            // Jika di halaman edit/view dan header berubah, redirect ke landing page
            window.location.href = currentPath.split(matchedType)[0];
            return true;
        }
        return false;
    };

    useEffect(() => {
        const broadcast = new BroadcastChannel('mfe_sample_channel');
        const handleMessage = (event) => {
            const { type, payload } = event.data;

            if (backToLandingPage()){
                return;
            };

            if (type === 'event.mfe-sample.cabang-dropdown.changed' && event.data?.payload.sourceTabId !== sessionStorage.getItem('tab-id')) {

                if (payload.newCabang){
                    setSelectedCabang(payload.newCabang);
                }

                showRevoConfirmDialog('Peringatan', `Cabang anda telah diubah di tab lain, apakah anda ingin melakukan reload data?`, () => {
                    sendBroadcastChangeCabang('event.mfe-sample.cabang-dropdown.request-reload-data');
                });
            }
        };
        broadcast.addEventListener('message', handleMessage);
        return () => {
            broadcast.removeEventListener('message', handleMessage);
            broadcast.close();
        };
    }, []);

    const handleCabangChange = useCallback(
        (e) => {
            const newCabang = listCabang.find((item) => item.value === e.value);
            if (newCabang) {
                setSelectedCabang(e.value);
                updateCabangData(newCabang);

                sendBroadcastChangeCabang('event.mfe-sample.cabang-dropdown.changed', { newCabang: e.value });
                sendBroadcastChangeCabang('event.mfe-sample.cabang-dropdown.request-reload-data');

                if (!backToLandingPage() && reloadPage) {
                    window.location.reload();
                }
            }
        },
        [listCabang, updateCabangData]
    );

    return (
        <>
            {/*<style>{dropdownStyle}</style>*/}
            <Dropdown
                key={selectedCabang}
                value={selectedCabang}
                onChange={handleCabangChange}
                options={listCabang}
                loading={isLoading}
                optionLabel="label"
                optionValue="value"
                placeholder="Cabang"
                panelClassName="w-full"
                appendTo="self"
            />
        </>
    );
};

HeaderInject.propTypes = {
    reloadPage: PropTypes.bool,
};

export default HeaderInject;
