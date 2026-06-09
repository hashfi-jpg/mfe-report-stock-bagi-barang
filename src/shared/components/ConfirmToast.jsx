import { Button } from 'primereact/button';
import { ConfirmDialog } from 'primereact/confirmdialog';
import '../styles/ConfirmToast.css';
import PropTypes from 'prop-types';
import { useState } from 'react';
const ConfirmToast = (props) => {
    const { onAccept, onReject, headlineText, subheadlineText, showConfirm, showYes = true, showNo = true, onHide } = props;
    const [isLoading, setIsLoading] = useState(false);

    const headlessConfirmContent = ({ headerRef, contentRef, footerRef, message }) => (
        <div className="flex flex-column align-items-center p-4 surface-overlay border-round">
            <div style={{ paddingLeft: '0.3rem', paddingRight: '0.3rem', background: 'linear-gradient(to bottom left, var(--surface-800), var(--primary-color))', width: '100%', borderRadius: '0.3rem' }}>
                <div className="flex justify-content-between align-content-center align-items-center w-100" style={{ height: '2.1rem' }}>
                    <h4 className="m-0" style={{ color: 'var(--surface-50)' }}>{headlineText || 'Headline Text Default'}</h4>
                    <Button
                        className="CloseButton"
                        icon="pi pi-times"
                        outlined
                        onClick={() => {
                            onReject();
                            if (onHide) onHide();
                        }}
                    />
                </div>
            </div>
            <p className="my-5 font-semibold text-lg" style={{ width: '95%', textAlign: 'center' }} ref={contentRef}>
                {subheadlineText || 'subheading text default'}
            </p>
            <div className="flex align-items-center gap-3" ref={footerRef}>
                {showNo && (
                    <Button
                        label="No"
                        outlined
                        onClick={(event) => {
                            onReject();
                            if (onHide) onHide();
                        }}
                        className="w-8rem"
                    />
                )}

                {showYes && (
                    <Button
                        label="Yes"
                        loading={isLoading}
                        onClick={async () => {
                            if (isLoading) return;
                            setIsLoading(true);
                            try {
                                await onAccept();
                            } catch (error) {
                                console.error(`Exception while doing something: ${error}`);
                                setIsLoading(false);
                            } finally {
                                setTimeout(() => {
                                    setIsLoading(false);
                                    if (onHide) {
                                        onHide();
                                    }
                                }, 1000);
                            }
                        }}
                        className="w-8rem"
                    />
                )}
            </div>
        </div>
    );

    return (
        <ConfirmDialog
            visible={!!showConfirm}
            group="headless"
            content={headlessConfirmContent}
            onHide={() => {
                if (onHide) onHide();
            }}
            // breakpoints={{ '960px': '75vw', '640px': '100vw' }}
            // style={{ width: '50vw' }}
            // dismissableMask={true}
            closeOnEscape={true}
        />
    );
};

ConfirmToast.propTypes = {
    onAccept: PropTypes.func,
    onReject: PropTypes.func,
    headlineText: PropTypes.string,
    subheadlineText: PropTypes.string,
    showConfirm: PropTypes.bool,
    showYes: PropTypes.bool,
    showNo: PropTypes.bool,
    onHide: PropTypes.func
};

export default ConfirmToast;
