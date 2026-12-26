// FemCare Centralized API Client

const getApiBaseUrl = () => {
    if (window.FEMCARE_API_URL) return window.FEMCARE_API_URL;
    // If served from a standalone frontend dev server (like port 5500, 5173, 3000, etc.)
    if (typeof window !== 'undefined' && window.location) {
        const port = window.location.port;
        const hostname = window.location.hostname;
        if (port && port !== '5000' && (hostname === 'localhost' || hostname === '127.0.0.1')) {
            return `http://${hostname}:5000/api`;
        }
    }
    return '/api';
};

window.API_BASE_URL = getApiBaseUrl();

class ApiError extends Error {
    constructor(message, status = 0, code = 'NETWORK_ERROR', details = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.code = code;
        this.details = details;
        this.isNetworkError = status === 0 || code === 'NETWORK_ERROR';
        this.isServerError = status >= 500;
        this.isAuthError = status === 401 || code === 'UNAUTHORIZED';
    }
}

window.ApiError = ApiError;

window.ApiClient = {
    getToken: function() {
        return localStorage.getItem('femcare_auth_token');
    },

    setToken: function(token) {
        if (token) {
            localStorage.setItem('femcare_auth_token', token);
        } else {
            localStorage.removeItem('femcare_auth_token');
        }
    },

    request: async function(endpoint, options = {}) {
        const url = endpoint.startsWith('http') ? endpoint : `${window.API_BASE_URL}${endpoint}`;
        
        const headers = {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        };

        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(url, {
                ...options,
                headers
            }).catch(err => {
                throw new ApiError('Network connection unavailable. Please check your internet connection.', 0, 'NETWORK_ERROR', err);
            });

            if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/me')) {
                console.warn('[API] Unauthorized response. Session expired.');
                if (window.AuthManager && typeof window.AuthManager.handleSessionExpired === 'function') {
                    window.AuthManager.handleSessionExpired();
                }
            }

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                let errorMsg = `Request failed (${response.status})`;
                let errorCode = response.status === 401 ? 'UNAUTHORIZED' : (response.status >= 500 ? 'SERVER_ERROR' : 'API_ERROR');
                let details = null;

                if (data.error && typeof data.error === 'object') {
                    errorMsg = data.error.message || errorMsg;
                    errorCode = data.error.code || errorCode;
                    details = data.error.details || null;
                } else if (typeof data.error === 'string') {
                    errorMsg = data.error;
                } else if (data.message) {
                    errorMsg = data.message;
                }

                throw new ApiError(errorMsg, response.status, errorCode, details);
            }

            return data;
        } catch (err) {
            if (!(err instanceof ApiError)) {
                err = new ApiError(err.message || 'An unexpected error occurred.', 0, 'UNKNOWN_ERROR', err);
            }
            console.error(`[API Error] ${options.method || 'GET'} ${endpoint}:`, err);
            throw err;
        }
    },

    get: function(endpoint, params = null) {
        let url = endpoint;
        if (params) {
            const qs = new URLSearchParams(params).toString();
            url += `?${qs}`;
        }
        return this.request(url, { method: 'GET' });
    },

    post: function(endpoint, body = {}) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(body)
        });
    },

    put: function(endpoint, body = {}) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(body)
        });
    },

    patch: function(endpoint, body = {}) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(body)
        });
    },

    delete: function(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
};
