import React, { createContext, useContext, useEffect, useState } from "react";
import api, { setAuthToken } from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // загрузка токена из localStorage
  useEffect(() => {
    const saved = localStorage.getItem("auth");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.token) {
          setToken(parsed.token);
          setAuthToken(parsed.token);
          api
            .get("/me")
            .then((res) => {
              setUser(res.data.user);
            })
            .catch(() => {
              localStorage.removeItem("auth");
              setAuthToken(null);
            })
            .finally(() => setLoading(false));
          return;
        }
      } catch {
        // ignore
      }
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    const res = await api.post("/auth/login", { username, password });
    setUser(res.data.user);
    setToken(res.data.token);
    setAuthToken(res.data.token);
    localStorage.setItem(
      "auth",
      JSON.stringify({ token: res.data.token, user: res.data.user })
    );
  };

  // РЕГИСТРАЦИЯ: только создаём пользователя, без авто-логина
  const register = async (data) => {
    const res = await api.post("/auth/register", data);
    return res.data; // на всякий случай возвращаем ответ
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setAuthToken(null);
    localStorage.removeItem("auth");
  };

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
