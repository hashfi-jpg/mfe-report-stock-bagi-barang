import {ProgressSpinner} from "primereact/progressspinner";
import PropTypes from 'prop-types';
import React from "react";

const LoadingBlur = ({ loading, title }) => {
    return (
        <div
            className={loading ? 'fixed left-0 top-0 z-50' : 'fixed left-0 top-0 z-50 hidden'}
            style={{
                background: 'rgba(169,169,169,0.34)',
                backdropFilter: 'blur(3px)',
                borderRadius: 0,
                height: '100vh',
                width: '100vw',
                margin: 0,
                padding: 0,
                zIndex: 1000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
            }}
        >
            <div className="flex flex-column justify-content-center align-content-center flex-wrap" style={{ height: 'auto' }}>
                <ProgressSpinner style={{width: '50px', height: '50px'}} strokeWidth="5" fill="rgba(169,169,169,0)" animationDuration=".5s" />
                <h2 style={{ fontWeight: 'bold', color: '#d32f00', textAlign: 'center' }}>{title ?? 'Please Wait'}</h2>
            </div>
        </div>
    );
}

LoadingBlur.propTypes = {
    loading: PropTypes.bool,
    title: PropTypes.string
};

export default LoadingBlur;