import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add token to requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Handle response errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Auth API
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    getCurrentUser: () => api.get('/auth/me'),
};

// Posts API
export const postsAPI = {
    getAll: () => api.get('/posts'),
    getById: (id) => api.get(`/posts/${id}`),
    create: (data) => api.post('/posts', data),
    delete: (id) => api.delete(`/posts/${id}`),
    search: (query) => api.get(`/posts/search?q=${encodeURIComponent(query)}`),
};

// Comments API
export const commentsAPI = {
    getByPost: (postId) => api.get(`/comments/post/${postId}`),
    getReplies: (commentId) => api.get(`/comments/${commentId}/replies`),
    createComment: (postId, data) => api.post(`/comments/post/${postId}`, data),
    createReply: (commentId, data) => api.post(`/comments/${commentId}/reply`, data),
    delete: (id) => api.delete(`/comments/${id}`),
};

export default api;
