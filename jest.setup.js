// jest.setup.js

import { TextEncoder, TextDecoder } from 'util';

global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// TAMBAHKAN KODE INI: Polyfill/mock untuk BroadcastChannel
global.BroadcastChannel = jest.fn(() => ({
    postMessage: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    close: jest.fn(),
}));

import '@testing-library/jest-dom';
