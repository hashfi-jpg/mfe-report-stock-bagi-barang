export const datetimeConvert = (dateString, options = {}) => {
    const { showTime = true, showSeconds = true } = options;
    if (!dateString) return '-'; // Menangani jika data tanggal kosong
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '-';
    const dd = String(date.getDate()).padStart(2, '0');
    const MM = String(date.getMonth() + 1).padStart(2, '0'); // Bulan dimulai dari 0
    const yyyy = date.getFullYear();
    let formattedDate = `${dd}/${MM}/${yyyy}`;
    if (showTime) {
        const HH = String(date.getHours()).padStart(2, '0');
        const mm = String(date.getMinutes()).padStart(2, '0');
        formattedDate += ` ${HH}:${mm}`;
        if (showSeconds) {
            const ss = String(date.getSeconds()).padStart(2, '0');
            formattedDate += `:${ss}`;
        }
    }

    return formattedDate;
};
