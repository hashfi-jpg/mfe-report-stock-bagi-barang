import React from 'react';
import { render, screen } from '@testing-library/react';
import { ExportIcon } from '../../../src/shared/icons/ExportIcon';

describe('ExportIcon Component', () => {
    it('should render the SVG icon correctly', () => {
        // Render the component
        const { container } = render(<ExportIcon />);

        // Find the SVG element itself. We can use a test ID or check its role.
        // For SVGs, it's often easiest to inspect the container.
        const svgElement = container.querySelector('svg');

        // 1. Check if the SVG element exists
        expect(svgElement).toBeInTheDocument();

        // 2. Check for essential SVG attributes
        expect(svgElement).toHaveAttribute('xmlns', 'http://www.w3.org/2000/svg');
        expect(svgElement).toHaveAttribute('width', '20');
        expect(svgElement).toHaveAttribute('height', '20');
        expect(svgElement).toHaveAttribute('viewBox', '0 0 24 24');
        expect(svgElement).toHaveClass('pi');
    });

    it('should contain the correct path element', () => {
        const { container } = render(<ExportIcon />);

        // Find the path element within the SVG
        const pathElement = container.querySelector('path');

        // 1. Check if the path element exists
        expect(pathElement).toBeInTheDocument();

        // 2. Check for essential path attributes
        expect(pathElement).toHaveAttribute('fill', 'currentColor');
        expect(pathElement).toHaveAttribute('d', 'M21 3H3a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1m-9 13a3 3 0 0 1-3-3H4V5h16v8h-5a3 3 0 0 1-3 3m4-5h-3v3h-2v-3H8l4-4.5z');
    });
});
