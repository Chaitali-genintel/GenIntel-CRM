import axios from "axios";
 
 
const axiosClient = axios.create({
 
  baseURL: "http://localhost:8000",
 
  headers: {
    "Content-Type": "application/json",
  },
});
 
 
// =====================================================
// REQUEST INTERCEPTOR
// =====================================================
 
axiosClient.interceptors.request.use(
 
  (config) => {
 
    const token = localStorage.getItem("access_token");
 
    if (token) {
 
      config.headers.Authorization = `Bearer ${token}`;
    }
 
    return config;
  },
 
  (error) => {
 
    return Promise.reject(error);
  }
);
 
 
// =====================================================
// RESPONSE INTERCEPTOR
// =====================================================
 
axiosClient.interceptors.response.use(
 
  (response) => response,
 
  (error) => {
 
    if (error.response?.status === 401) {
 
      localStorage.removeItem("access_token");
 
      localStorage.removeItem("user");
 
      window.location.href = "/login";
    }
 
    return Promise.reject(error);
  }
);
 
 
export default axiosClient;