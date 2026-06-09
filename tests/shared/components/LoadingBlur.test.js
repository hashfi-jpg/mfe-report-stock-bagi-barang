import React from 'react';
import { render, screen } from '@testing-library/react';
import LoadingBlur from '../../../src/shared/components/LoadingBlur';

// Mock the ProgressSpinner component from PrimeReact as we don't need to test its functionality
jest.mock('primereact/progressspinner', () => ({
    ProgressSpinner: () => <div data-testid="progress-spinner" />
}));

describe('LoadingBlur Component', () => {
    it('is hidden when loading is false', () => {
        // Render the component with loading={false}
        const { container } = render(<LoadingBlur loading={false} />);

        // The main div should have the 'hidden' class
        const mainDiv = container.firstChild;
        expect(mainDiv).toHaveClass('hidden');
    });

    it('is visible when loading is true', () => {
        // Render the component with loading={true}
        const { container } = render(<LoadingBlur loading={true} />);

        // The main div should NOT have the 'hidden' class
        const mainDiv = container.firstChild;
        expect(mainDiv).not.toHaveClass('hidden');
    });

    it('displays the default title "Please Wait" when loading and no title is provided', () => {
        render(<LoadingBlur loading={true} />);

        // Check for the default text
        expect(screen.getByText('Please Wait')).toBeInTheDocument();

        // Check that the mocked spinner is also rendered
        expect(screen.getByTestId('progress-spinner')).toBeInTheDocument();
    });

    it('displays a custom title when provided', () => {
        const customTitle = 'Memuat Data Pengguna...';
        render(<LoadingBlur loading={true} title={customTitle} />);

        // Check for the custom title
        expect(screen.getByText(customTitle)).toBeInTheDocument();

        // Ensure the default title is not present
        expect(screen.queryByText('Please Wait')).not.toBeInTheDocument();
    });
});
