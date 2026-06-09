import { base64ToExcel } from '../../../src/shared/services/base64ToExcel';

describe('base64ToExcel', () => {
    // Mock global objects that are not available or need to be controlled in JSDOM
    let mockLink;
    let appendChildSpy;
    let removeChildSpy;
    let clickSpy;
    let consoleErrorSpy;

    beforeEach(() => {
        // Mock the 'a' element and its click method
        clickSpy = jest.fn();
        mockLink = {
            href: '',
            setAttribute: jest.fn(),
            click: clickSpy,
        };

        // Spy on document methods to track DOM manipulation
        appendChildSpy = jest.spyOn(document.body, 'appendChild').mockImplementation(() => {});
        removeChildSpy = jest.spyOn(document.body, 'removeChild').mockImplementation(() => {});
        jest.spyOn(document, 'createElement').mockImplementation(() => mockLink);

        // Mock window.URL methods
        global.URL.createObjectURL = jest.fn(() => 'mock-url');
        global.URL.revokeObjectURL = jest.fn();

        // Spy on console.error to check error messages
        consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        // Restore all mocks to their original state after each test
        jest.restoreAllMocks();
    });

    it('should successfully create and click a download link for valid base64 data', () => {
        // A valid base64 string for "hello"
        const validBase64 = 'aGVsbG8=';
        const fileName = 'test-file.xlsx';

        const result = base64ToExcel(validBase64, fileName);

        // Check Blob creation
        expect(global.URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob));

        // Check link creation and configuration
        expect(document.createElement).toHaveBeenCalledWith('a');
        expect(mockLink.href).toBe('mock-url');
        expect(mockLink.setAttribute).toHaveBeenCalledWith('download', fileName);

        // Check DOM manipulation and click simulation
        expect(appendChildSpy).toHaveBeenCalledWith(mockLink);
        expect(clickSpy).toHaveBeenCalledTimes(1);
        expect(removeChildSpy).toHaveBeenCalledWith(mockLink);

        // Check cleanup
        expect(global.URL.revokeObjectURL).toHaveBeenCalledWith('mock-url');

        // Check return value
        expect(result).toBe(true);
        expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it('should log an error and return undefined if base64Data is null or undefined', () => {
        // Test with null
        const resultNull = base64ToExcel(null, 'test.xlsx');
        expect(resultNull).toBeUndefined();
        expect(consoleErrorSpy).toHaveBeenCalledWith('Data base64 tidak valid');

        // Test with undefined
        const resultUndefined = base64ToExcel(undefined, 'test.xlsx');
        expect(resultUndefined).toBeUndefined();
        expect(consoleErrorSpy).toHaveBeenCalledWith('Data base64 tidak valid');
    });

    it('should handle errors during atob conversion and return false', () => {
        // An invalid base64 string that will cause atob to throw an error
        const invalidBase64 = 'invalid-base64-string';
        const fileName = 'error-file.xlsx';

        const result = base64ToExcel(invalidBase64, fileName);

        // Check that the error was logged
        expect(consoleErrorSpy).toHaveBeenCalledWith(
            'Error saat mengkonversi base64 ke Excel:',
            expect.any(Error)
        );

        // Check that cleanup functions were not called
        expect(appendChildSpy).not.toHaveBeenCalled();
        expect(clickSpy).not.toHaveBeenCalled();

        // Check return value
        expect(result).toBe(false);
    });
});
