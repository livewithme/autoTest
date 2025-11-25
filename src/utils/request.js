import axios from "axios";
import { ElMessage } from "element-plus";

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "",
  timeout: 10000,
});

request.interceptors.request.use(
  (config) => {
    // 添加认证token
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

request.interceptors.response.use(
  (response) => {
    const { code, message, data, result } = response.data;
    if (code === 200 || result == 200) {
      return { data, message };
    } else {
      ElMessage.error(message || "请求失败");
      return Promise.reject(new Error(message || "Error"));
    }
  },
  (error) => {
    ElMessage.error(error.message || "网络错误");
    return Promise.reject(error);
  }
);

export default request;
