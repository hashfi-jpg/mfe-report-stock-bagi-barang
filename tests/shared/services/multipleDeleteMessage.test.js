import { multipleDeleteMessage } from '../../../src/shared/services/multipleDeleteMessage';

describe('multipleDeleteMessage', () => {
    const fieldName = 'name';
    const masterName = 'item'; // masterName is not used in the function, but we pass it for completeness

    it('should return a message for empty or no data', () => {
        // Test with null data
        expect(multipleDeleteMessage(null, fieldName, masterName)).toBe('Data Selected Empty');

        // Test with empty array
        expect(multipleDeleteMessage([], fieldName, masterName)).toBe('Data Selected Empty');
    });

    it('should format the message correctly for a single item', () => {
        const data = [{ id: 1, name: 'Apple' }];
        const expectedMessage = 'Apakah Anda yakin ingin menghapus Apple?';
        expect(multipleDeleteMessage(data, fieldName, masterName)).toBe(expectedMessage);
    });

    it('should format the message correctly for two items', () => {
        const data = [
            { id: 1, name: 'Apple' },
            { id: 2, name: 'Orange' }
        ];
        const expectedMessage = 'Apakah Anda yakin ingin menghapus Apple, dan Orange?';
        expect(multipleDeleteMessage(data, fieldName, masterName)).toBe(expectedMessage);
    });

    it('should format the message correctly for three items', () => {
        const data = [
            { id: 1, name: 'Apple' },
            { id: 2, name: 'Orange' },
            { id: 3, name: 'Banana' }
        ];
        const expectedMessage = 'Apakah Anda yakin ingin menghapus Apple, Orange, dan Banana?';
        expect(multipleDeleteMessage(data, fieldName, masterName)).toBe(expectedMessage);
    });

    it('should return a summary message for more than three items', () => {
        const data = [
            { id: 1, name: 'Apple' },
            { id: 2, name: 'Orange' },
            { id: 3, name: 'Banana' },
            { id: 4, name: 'Grape' }
        ];
        const expectedMessage = 'Apakah Anda yakin ingin menghapus 4 baris ini?';
        expect(multipleDeleteMessage(data, fieldName, masterName)).toBe(expectedMessage);
    });

    it('should handle different field names', () => {
        const data = [{ id: 1, product: 'Laptop' }];
        const expectedMessage = 'Apakah Anda yakin ingin menghapus Laptop?';
        expect(multipleDeleteMessage(data, 'product', masterName)).toBe(expectedMessage);
    });
});
