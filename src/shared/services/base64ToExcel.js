/**
 * Mengkonversi data base64 menjadi file Excel yang dapat diunduh
 * @param {string} base64Data - Data base64 dari file Excel
 * @param {string} fileName - Nama file yang akan diunduh
 */
export const base64ToExcel = (base64Data, fileName) => {
    if (!base64Data) {
        console.error('Data base64 tidak valid');
        return;
    }

    try {
        // Konversi base64 ke array buffer
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);

        // Buat blob dan URL untuk diunduh
        const blob = new Blob([byteArray], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);

        // Buat link untuk mengunduh file
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();

        // Bersihkan
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        return true;
    } catch (error) {
        console.error('Error saat mengkonversi base64 ke Excel:', error);
        return false;
    }
};

export default base64ToExcel;
