import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import TabMenu from '../../../src/shared/components/TabMenu';

// Mock PrimeReact's TabView and TabPanel
jest.mock('primereact/tabview', () => {
    // Import React di dalam scope mock untuk mengatasi ReferenceError
    const mockReact = require('react');
    return {
        TabView: ({ activeIndex, onTabChange, children, className }) => (
            <div data-testid="tabview" className={className}>
                <div className="tab-headers">
                    {mockReact.Children.map(children, (child, index) => (
                        <button key={index} onClick={() => onTabChange({ index })}>
                            {child.props.header}
                        </button>
                    ))}
                </div>
                <div className="tab-content">
                    {/* Render content of the active tab */}
                    {children[activeIndex]}
                </div>
            </div>
        ),
        TabPanel: ({ children }) => <div>{children}</div>,
    };
});

describe('TabMenu Component', () => {
    const tabs = [
        { header: 'Tab 1', content: <div>Konten Tab 1</div> },
        { header: 'Tab 2', content: <div>Konten Tab 2</div> },
        { header: 'Tab 3', content: <div>Konten Tab 3</div> },
    ];

    it('renders all tab headers', () => {
        render(<TabMenu tabs={tabs} activeIndex={0} onTabChange={() => {}} />);
        expect(screen.getByRole('button', { name: 'Tab 1' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tab 2' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tab 3' })).toBeInTheDocument();
    });

    it('displays the content of the active tab', () => {
        render(<TabMenu tabs={tabs} activeIndex={1} onTabChange={() => {}} />);
        expect(screen.getByText('Konten Tab 2')).toBeInTheDocument();
        // Pastikan konten lain tidak dirender
        expect(screen.queryByText('Konten Tab 1')).not.toBeInTheDocument();
    });

    it('calls onTabChange with the correct index when a tab is clicked', () => {
        const handleTabChange = jest.fn();
        render(<TabMenu tabs={tabs} activeIndex={0} onTabChange={handleTabChange} />);

        // Klik pada header tab kedua
        fireEvent.click(screen.getByRole('button', { name: 'Tab 2' }));

        expect(handleTabChange).toHaveBeenCalledTimes(1);
        // Event yang dikirim oleh PrimeReact TabView memiliki properti 'index'
        expect(handleTabChange).toHaveBeenCalledWith({ index: 1 });
    });

    it('applies the provided className to the TabView', () => {
        const { getByTestId } = render(
            <TabMenu tabs={tabs} activeIndex={0} onTabChange={() => {}} className="custom-class" />
        );
        // Cek apakah komponen mock TabView menerima className
        expect(getByTestId('tabview')).toHaveClass('custom-class');
    });
});