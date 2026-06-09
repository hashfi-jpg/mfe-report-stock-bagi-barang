module.exports = {
    // Menunjukkan bahwa lingkungan testing adalah JSDOM (simulasi browser)
    testEnvironment: 'jsdom',

    // Tentukan folder mana saja yang berisi file source code dan file test.
    // Jest akan secara otomatis mencari file test di dalam folder-folder ini.
    roots: ['<rootDir>/src', '<rootDir>/tests'],

    // Setup file yang akan dijalankan sebelum setiap test
    setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],

    // Module Name Mapper untuk menangani file non-JS dan mock modul
    moduleNameMapper: {
        // Memberitahu Jest untuk mengganti impor '@revoapp/revoapp' dengan file mock kita

        // Mock untuk file statis (ini sudah ada)
        '\\.(css|less|scss|sass)$': '<rootDir>/tests/__mocks__/styleMock.js',
        '\\.(gif|ttf|eot|svg|png|woff|woff2)$': '<rootDir>/tests/__mocks__/fileMock.js',

        // Mapping untuk dependensi dari MFE lain
        '^@revoapp/revoapp$': '<rootDir>/tests/__mocks__/revoapp.mock.js',
        '^MainMenu/useMenuPermissions$': '<rootDir>/tests/__mocks__/useMenuPermissions.mock.js',

        // Tambahkan mock untuk jspdf dan jspdf-autotable
        '^jspdf$': '<rootDir>/tests/__mocks__/jspdf.mock.js',
        '^jspdf-autotable$': '<rootDir>/tests/__mocks__/jspdf-autotable.mock.js',
    },

    // Mengabaikan folder node_modules dan dist/build
    testPathIgnorePatterns: ['/node_modules/', '/dist/', '/build/'],

    // Laporan cakupan (coverage) tetap menunjuk ke folder `src`
    collectCoverage: true,
    collectCoverageFrom: [
        'src/entities/**/*.{js,jsx}',
        'src/shared/**/*.{js,jsx}',
        // Abaikan file-file yang tidak perlu di-test
        '!src/**/index.{js,jsx}',
        '!src/entities/demo/**/*.{js,jsx}',
        '!src/internal/**/*.{js,jsx,json}',
    ],
    coverageReporters: ['json', 'lcov', 'text', 'clover'],
};