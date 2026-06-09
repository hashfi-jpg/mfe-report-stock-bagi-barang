// __mocks__/jspdf.mock.js
module.exports = jest.fn().mockImplementation(() => ({
    text: jest.fn(),
    save: jest.fn(),
}));