import axios from 'axios';

// --- Helper Functions ---

/**
 * Mengirimkan custom event global untuk notifikasi.
 * @param {string} type - Tipe notifikasi ('error', 'unauthorized').
 * @param {string} message - Pesan yang akan ditampilkan.
 */
const dispatchNotificationEvent = (type, message) => {
    const event = new CustomEvent('axios:notification', {
        detail: { type, message }
    });
    window.dispatchEvent(event);
};

/**
 * Menangani error yang berasal dari response server (misal: 404, 500).
 * @param {object} error - Objek error dari Axios.
 */
const handleApiError = (error) => {
    const { status, statusText, config } = error.response;
    let message = statusText || 'An error occurred';

    switch (status) {
        case 401:
            // Kirim event khusus untuk unauthorized agar bisa ditangani (misal: redirect ke login)
            dispatchNotificationEvent('unauthorized', 'Session expired. Please log in again.');
            break;
        case 403:
            message = 'Forbidden: You do not have permission to access this resource.';
            console.error(message);
            dispatchNotificationEvent('error', message);
            break;
        case 404:
            message = `Not Found: The requested resource was not found at ${config.url}`;
            console.error(message);
            dispatchNotificationEvent('error', message);
            break;
        default:
            console.error(`API Error ${status}:`, error);
            dispatchNotificationEvent('error', message);
    }
};

/**
 * Menangani error jaringan (tidak ada response dari server).
 * @param {object} error - Objek error dari Axios.
 */
const handleNetworkError = (error) => {
    const message = 'Network Error: Please check your internet connection.';
    console.error(message, error);
    dispatchNotificationEvent('error', message);
};

// --- Axios Instance Setup ---

const axiosInstance = axios.create({
    baseURL: process.env.REACT_APP_API_URL
});

// Request Interceptor: Menambahkan headers ke setiap request
axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('accessToken');
        const headers = {
            'Maindealer-ID': localStorage.getItem('Maindealer-ID') || '',
            'Category-ID': localStorage.getItem('Category-ID') || '',
            'Company-ID': localStorage.getItem('Company-ID') || '',
            'Site-ID': localStorage.getItem('Site-ID') || ''
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        config.headers = { ...config.headers, ...headers };
        return config;
    },
    (error) => {
        throw error;
    }
);

// Response Interceptor: Menangani error secara global
axiosInstance.interceptors.response.use(
    (response) => response, // Sukses, tidak perlu melakukan apa-apa
    (error) => {
        if (error.response) {
            handleApiError(error);
        } else if (error.request) {
            handleNetworkError(error);
        } else {
            console.error('Generic Error:', error);
            dispatchNotificationEvent('error', error.message || 'An unexpected error occurred.');
        }
        throw error;
    }
);

export default axiosInstance;