// __mocks__/useMenuPermissions.mock.js
export const useMenuPermissions = () => ({
    canCreate: true,
    canRead: true,
    canUpdate: true,
    canDelete: true,
    canUpload: true,
    canPrint: true,
    canExport: true,
});

// Anda bisa membuat beberapa mock dengan nama berbeda jika perlu
export const useAnotherPermission = () => ({
    // ...
});