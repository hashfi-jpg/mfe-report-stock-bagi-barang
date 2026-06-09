import React from 'react';
import PropTypes from 'prop-types';

const LabelRequired = ({ children }) => {
    return (
        <div className="flex items-center">
            <span>{children}</span>
            <span className="text-red-500 ml-0.5">*</span>
        </div>
    );
};

LabelRequired.propTypes = {
    children: PropTypes.node.isRequired
};

export default LabelRequired;
