import axios from 'axios';

// Fungsi untuk mendapatkan parameter berdasarkan kode
export const fetchUserSetings = async () => {
    try {
        const token = localStorage.getItem('accessToken');

        if (!token) {
            throw new Error('No access token found');
        }

        const response = await axios.get(`${process.env.REACT_APP_API_URL}msf_iam/user-header`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        return response.data;
    } catch (error) {
        console.error('Error saat mengambil parameter:', error);
        throw error;
    }
};

export const fetchMaindealers = async () => {
    try {
        const token = localStorage.getItem('accessToken');

        if (!token) {
            throw new Error('No access token found');
        }

        const response = await axios.get(`${process.env.REACT_APP_API_URL}/msf_master_scm/maindealer`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        return response.data;
    } catch (error) {
        console.error('Error saat mengambil parameter:', error);
        throw error;
    }
};
