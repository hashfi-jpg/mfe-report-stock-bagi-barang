import React from 'react';
import packageJson from '../package.json';

const AppVersion = () => {
    return <span>{packageJson.version}</span>;
};

export default AppVersion;
