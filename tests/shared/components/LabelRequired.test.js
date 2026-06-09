import React from 'react';
import { render, screen } from '@testing-library/react';
import LabelRequired from '../../../src/shared/components/LabelRequired';

describe('LabelRequired Component', () => {
    it('renders its children correctly', () => {
        render(<LabelRequired>Nama Lengkap</LabelRequired>);
        // Check that the text content is present
        expect(screen.getByText(/Nama Lengkap/i)).toBeInTheDocument();
    });

    it('renders the required asterisk (*)', () => {
        render(<LabelRequired>Nama</LabelRequired>);
        // The asterisk is in its own span, so we can find it by its text content
        expect(screen.getByText('*')).toBeInTheDocument();
    });

    it('renders complex children like other components', () => {
        const ComplexChild = () => <span>Email Address</span>;
        render(
            <LabelRequired>
                <ComplexChild />
            </LabelRequired>
        );
        expect(screen.getByText('Email Address')).toBeInTheDocument();
        expect(screen.getByText('*')).toBeInTheDocument();
    });
});