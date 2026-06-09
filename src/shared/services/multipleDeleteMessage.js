export function multipleDeleteMessage(data, fieldName, masterName) {
    if (!data || data.length === 0) {
        return 'Data Selected Empty';
    }
    const names = data.map(item => item[fieldName]);
    const total = names.length;

    if (total > 3) {
        return `Apakah Anda yakin ingin menghapus ${total} baris ini?`;
    }

    const formattedNames = names.slice(0, -1).join(', ') + (total > 1 ? `, dan ${names[total - 1]}` : names[0]);
    return `Apakah Anda yakin ingin menghapus ${formattedNames}?`;
}