import React from 'react';
import { InputText } from 'primereact/inputtext';
import { Avatar } from 'primereact/avatar';
import { Badge } from 'primereact/badge';
import { Divider } from 'primereact/divider';
import { Button } from 'primereact/button';
import HeaderInject from './HeaderInject';
import PropTypes from 'prop-types';

export default function HeaderMicrofrontend({ refreshPage=false }) {
    return (
        <div className="flex align-items-center px-3 py-3 mb-4 shadow-3" style={{ backgroundColor: 'var(--primary-500)', borderRadius: '10px' }}>
            {/* Kiri */}
            <HeaderInject reloadPage={refreshPage} />

            {/* Tengah: Flex grow biar space */}
            <div className="flex-1"></div>

            {/* Search */}
            <span className="p-input-icon-right mr-3">
                <InputText disabled placeholder="Search menu..." />
            </span>

            {/* Icon Bell */}
            <Button icon="pi pi-bell" text rounded className="mr-2" style={{ color: 'white' }} />

            {/* Icon Setting */}
            <Button icon="pi pi-cog" text rounded className="mr-2" style={{ color: 'white' }} />

            {/* Divider */}
            <Divider layout="vertical" className="mx-3" style={{ height: '2rem', backgroundColor: 'rgba(255,255,255,0.5)' }} />

            {/* Avatar + Username + Badge */}
            <div className="flex align-items-center">
                <Avatar label="U" shape="circle" className="mr-2" style={{ backgroundColor: 'var(--surface-200)' }} />
                <div className="flex flex-column mr-2" style={{ fontWeight: 'bold' }}>
                    User Dummy
                    <Badge value="Role" style={{ backgroundColor: 'var(--surface-200)', color: 'var(--surface-800)', fontSize: '0.7rem' }} />
                </div>
            </div>
        </div>
    );
}

HeaderMicrofrontend.propTypes = {
    refreshPage: PropTypes.bool
};
