/**
 * Timezone Converter Utility
 * Library sederhana untuk menangani konversi waktu antara UTC dan GMT.
 * Sangat cocok digunakan di Frontend (MFE/React) untuk sinkronisasi waktu tampilan.
 */
export class RevoTimezone {
    /**
     * Mengambil GMT offset default dari session company via globalThis atau localStorage.
     * @returns {string | number} String offset (contoh: '+07:00') atau Number
     */
    static getDefaultOffset() {
        if (typeof window !== 'undefined') {
            const configTimezone = globalThis.__HEADER_CONFIG__?.itimezone;

            if (configTimezone !== undefined && configTimezone !== null) {
                return configTimezone;
            }

            const storedTimezone = localStorage.getItem('Timezone');
            if (storedTimezone) {
                return storedTimezone;
            }
        }
        return '+07:00'; // Default fallback (WIB)
    }

    static parseOffsetToMinutes(offset) {
        if (typeof offset === 'number') {
            return offset * 60;
        }

        const numericOffset = Number(offset);
        if (!isNaN(numericOffset)) {
            return numericOffset * 60;
        }

        const cleanOffset = offset
            .trim()
            .toUpperCase()
            .replace('GMT', '')
            .replace('UTC', '');

        const match = cleanOffset.match(/^([+-]?)(\d{1,2})(?::?(\d{2}))?$/);
        if (!match) return 0;

        const sign = match[1] === '-' ? -1 : 1;
        const hours = Number(match[2]);
        const minutes = Number(match[3] || 0);

        return sign * ((hours * 60) + minutes);
    }

    static formatDateToString(date) {
        const year = date.getUTCFullYear();
        const month = String(date.getUTCMonth() + 1).padStart(2, '0');
        const day = String(date.getUTCDate()).padStart(2, '0');
        const hour = String(date.getUTCHours()).padStart(2, '0');
        const minute = String(date.getUTCMinutes()).padStart(2, '0');
        const second = String(date.getUTCSeconds()).padStart(2, '0');

        return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
    }

    static formatDateToISOString(date) {
        const year = date.getUTCFullYear();
        const month = String(date.getUTCMonth() + 1).padStart(2, '0');
        const day = String(date.getUTCDate()).padStart(2, '0');
        const hour = String(date.getUTCHours()).padStart(2, '0');
        const minute = String(date.getUTCMinutes()).padStart(2, '0');
        const second = String(date.getUTCSeconds()).padStart(2, '0');
        const ms = String(date.getUTCMilliseconds()).padStart(3, '0');

        return `${year}-${month}-${day}T${hour}:${minute}:${second}.${ms}Z`;
    }

    static gmtToUtc(dateTimeValue, format = 'date', offset = this.getDefaultOffset()) {
        let normalizedValue = typeof dateTimeValue === 'string'
            ? dateTimeValue.trim().replace(' ', 'T')
            : dateTimeValue;

        if (typeof normalizedValue === 'string' && !/([zZ]|[+-]\d{2}:?\d{2})$/.test(normalizedValue)) {
            normalizedValue += 'Z';
        }

        const date = new Date(normalizedValue);
        const offsetMinutes = this.parseOffsetToMinutes(offset);

        const utcTime = date.getTime() - (offsetMinutes * 60 * 1000);
        const resultDate = new Date(utcTime);

        if (format === 'iso') return this.formatDateToISOString(resultDate);
        if (format === 'string') return this.formatDateToString(resultDate);
        return resultDate;
    }

    static utcToGmt(utcDateTimeValue, format = 'date', offset = this.getDefaultOffset()) {
        let normalizedValue = typeof utcDateTimeValue === 'string'
            ? utcDateTimeValue.trim().replace(' ', 'T')
            : utcDateTimeValue;

        if (typeof normalizedValue === 'string' && !/([zZ]|[+-]\d{2}:?\d{2})$/.test(normalizedValue)) {
            normalizedValue += 'Z';
        }

        const date = new Date(normalizedValue);
        const offsetMinutes = this.parseOffsetToMinutes(offset);

        const gmtTime = date.getTime() + (offsetMinutes * 60 * 1000);
        const resultDate = new Date(gmtTime);

        if (format === 'iso') return this.formatDateToISOString(resultDate);
        if (format === 'string') return this.formatDateToString(resultDate);
        return resultDate;
    }

    static getCurrentTimeSession(format = 'date') {
        const now = new Date();
        const companyTimeDate = this.utcToGmt(now.toISOString(), 'date', this.getDefaultOffset());

        if (format === 'iso') return this.formatDateToISOString(companyTimeDate);
        if (format === 'string') return this.formatDateToString(companyTimeDate);
        return companyTimeDate;
    }

    static shiftTimezone(dateTimeValue, fromOffset, format = 'date', toOffset = this.getDefaultOffset()) {
        let normalizedValue = dateTimeValue.trim().replace(' ', 'T');
        normalizedValue = normalizedValue.replace(/([zZ]|[+-]\d{2}:?\d{2})$/, '') + 'Z';

        const fakeUtcDate = new Date(normalizedValue);
        const diffMinutes = this.parseOffsetToMinutes(toOffset) - this.parseOffsetToMinutes(fromOffset);

        const shiftedTime = fakeUtcDate.getTime() + (diffMinutes * 60 * 1000);
        const resultDate = new Date(shiftedTime);

        if (format === 'iso') return this.formatDateToISOString(resultDate);
        if (format === 'string') return this.formatDateToString(resultDate);
        return resultDate;
    }

    static getCurrentUtcTime(format = 'date') {
        const now = new Date();
        if (format === 'iso') return this.formatDateToISOString(now);
        if (format === 'string') return this.formatDateToString(now);
        return now;
    }
}