import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");

  const onChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await login(form.username, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Ошибка входа");
    }
  };

  const handleForgot = () => {
    alert("Функция «Забыл пароль?» пока не реализована 🙂");
  };

  return (
    <div className="auth-container">
      <div className="auth-panel">
        <div className="auth-hero">
          <h1>Messenger</h1>
          <p>
            Общайся с друзьями, создавай совместные группы,
            ставь реакции и 
            настраивай свой профиль.
          </p>
          <ul>
            <li>Личные и общие чаты</li>
            <li>Фото, голосовые, реакции</li>
            <li>Настройка профиля и темы</li>
          </ul>
        </div>

        <form className="auth-card" onSubmit={onSubmit}>
          <h2>Вход в аккаунт</h2>
          <p className="auth-subtitle">
            Введите логин и пароль, чтобы открыть мессенджер
          </p>

          {error && <div className="error">{error}</div>}

          <label className="field">
            <span className="field-label">Логин</span>
            <input
              className="field-input"
              name="username"
              value={form.username}
              onChange={onChange}
              required
              placeholder="Например, user01"
            />
          </label>

          <label className="field">
            <span className="field-label">Пароль</span>
            <input
              className="field-input"
              name="password"
              type="password"
              value={form.password}
              onChange={onChange}
              required
              placeholder="Ваш пароль"
            />
          </label>

          <div className="forgot-password">
            <button
              type="button"
              className="link-button"
              onClick={handleForgot}
            >
              Забыл пароль?
            </button>
          </div>

          <button type="submit" className="primary-btn">
            Войти
          </button>

          <div className="auth-footer">
            Нет аккаунта? <Link to="/register">Создать</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
