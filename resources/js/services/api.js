import axios from "axios";

const API = axios.create({
    baseURL: "/api",
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
    },
});

API.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Allow Axios to set correct multipart boundary for file uploads
    if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
    }
    
    return config;
});

API.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            const isPublicPage = 
                window.location.pathname === "/" || 
                window.location.pathname === "/products" ||
                window.location.pathname.startsWith("/product/") ||
                window.location.pathname.includes("/login") ||
                window.location.pathname.includes("/register");

            if (!isPublicPage) {
                window.location.href = "/login";
            }
        }
        return Promise.reject(error);
    }
);

export default API;
