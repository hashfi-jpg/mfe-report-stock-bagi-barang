import axios from 'axios';

export const fetchMenus = async (setMenus) => {
    const token = localStorage.getItem('accessToken');
    axios
        .get('http://localhost/api/msf_mgmt/mainmenu/mainmenu?appId=' + process.env.REACT_APP_ID, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        })
        .then((response) => {
            setMenus(response.data);
        })
        .catch((error) => {
            console.error('Error fetching menus:', error);
        });
};