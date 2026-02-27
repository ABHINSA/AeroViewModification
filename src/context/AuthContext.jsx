import React, { createContext, useState, useEffect, useCallback } from "react";
import axios from "axios";

export const AuthContext = createContext();

const AuthContextProvider = ({ children }) => {
  const [authKey, setAuthKey] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize auth key from localStorage on mount
  useEffect(() => {
    // Try to get authKey from Redux persist first
    const persistedState = localStorage.getItem("persist:root");
    let storedAuthKey = null;

    if (persistedState) {
      try {
        const parsed = JSON.parse(persistedState);
        const authState = JSON.parse(parsed.auth);
        storedAuthKey = authState.authKey;
      } catch (e) {
        console.error("Error parsing persisted state:", e);
      }
    }

    // Fallback to direct localStorage
    if (!storedAuthKey) {
      storedAuthKey = localStorage.getItem("authKey");
    }

    if (storedAuthKey) {
      setAuthKey(storedAuthKey);
      // Set the header immediately if token exists
      axios.defaults.headers.common["auth-key"] = storedAuthKey;
    }
    setLoading(false);
  }, []);

  // Setup axios interceptor to add auth header
  useEffect(() => {
    const requestInterceptor = axios.interceptors.request.use(
      (config) => {
        // Exclude login and registration endpoints from requiring auth header
        const isAuthEndpoint =
          config.url.includes("/Login/UserLogin") ||
          config.url.includes("/UserRegister/PostUserDetails");

        // Add auth-key header for all non-auth endpoints
        if (!isAuthEndpoint && authKey) {
          config.headers["auth-key"] = authKey;
        }

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor for handling auth errors
    const responseInterceptor = axios.interceptors.response.use(
      (response) => {
        // Extract and store auth key from login response
        if (
          response.config.url.includes("/Login/UserLogin") &&
          response.data.AuthKey
        ) {
          setAuthKey(response.data.AuthKey);
          localStorage.setItem("authKey", response.data.AuthKey);
          axios.defaults.headers.common["auth-key"] = response.data.AuthKey;
        }

        return response;
      },
      (error) => {
        // Handle 401 Unauthorized errors
        if (error.response?.status === 401) {
          // Clear auth key on unauthorized
          clearAuthKey();
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, [authKey]);

  const clearAuthKey = useCallback(() => {
    setAuthKey(null);
    localStorage.removeItem("authKey");
    delete axios.defaults.headers.common["auth-key"];
  }, []);

  const setAuth = useCallback((token) => {
    setAuthKey(token);
    localStorage.setItem("authKey", token);
    axios.defaults.headers.common["auth-key"] = token;
  }, []);

  const value = {
    authKey,
    setAuth,
    clearAuthKey,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContextProvider;
