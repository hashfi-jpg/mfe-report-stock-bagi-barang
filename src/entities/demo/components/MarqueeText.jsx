import React from 'react';
import PropTypes from 'prop-types';
import '../style/marqueetext.css';

const MarqueeText = ({ text, speed = 10, direction = 'left' }) => {
    return (
        <div className={`marquee-container ${direction}`}>
            <div className="marquee-content" style={{ animationDuration: `${speed}s` }}>
                {text}
            </div>
        </div>
    );
};

MarqueeText.propTypes = {
    text: PropTypes.string,
    speed: PropTypes.number,
    direction: PropTypes.oneOf(['left', 'right']),
};

export default MarqueeText;
