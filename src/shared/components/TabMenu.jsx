import React from 'react';
import { TabView, TabPanel } from 'primereact/tabview';
import PropTypes from 'prop-types';

const TabMenu = ({ activeIndex, onTabChange, tabs, className }) => {
  return (
    <TabView 
      activeIndex={activeIndex} 
      onTabChange={onTabChange}
      className={className}
    >
      {tabs.map((tab) => (
        <TabPanel key={tab.header} header={tab.header}>
          <div className="page-content">
            {tab.content}
          </div>
        </TabPanel>
      ))}
    </TabView>
  );
};

TabMenu.propTypes = {
  activeIndex: PropTypes.number.isRequired,
  onTabChange: PropTypes.func.isRequired,
  className: PropTypes.string,
  tabs: PropTypes.arrayOf(
    PropTypes.shape({
      header: PropTypes.string.isRequired,
      content: PropTypes.node.isRequired
    })
  ).isRequired
};

export default TabMenu;
