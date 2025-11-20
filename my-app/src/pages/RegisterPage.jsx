import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "",
    password: "",
    displayName: "",
  });
  const [error, setError] = useState("");

  const onChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await register(form); // без avatarUrl
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "Ошибка регистрации");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-panel">
        <div className="auth-hero">
          <h1>Создай свой аккаунт</h1>
          <p>
            Один логин — и все чаты под рукой. Фото, голосовые, реакции и
            настраиваемый профиль.
          </p>
          <ul>
            <li>Сохраняем всё в JSON-файле</li>
            <li>Личные чаты с пользователями</li>
            <li>Гибкие настройки профиля</li>
          </ul>
        </div>

        <form className="auth-card" onSubmit={onSubmit}>
          <h2>Регистрация</h2>
          <p className="auth-subtitle">Придумайте логин и пароль</p>

          {error && <div className="error">{error}</div>}

          <label className="field">
            <span className="field-label">Логин</span>
            <input
              className="field-input"
              name="username"
              value={form.username}
              onChange={onChange}
              required
              placeholder="Логин для входа"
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
              placeholder="Минимум 4 символа"
            />
          </label>

          <label className="field">
            <span className="field-label">Отображаемое имя</span>
            <input
              className="field-input"
              name="displayName"
              value={form.displayName}
              onChange={onChange}
              placeholder="Как вас будут видеть в чате"
            />
          </label>

          <button type="submit" className="primary-btn">
            Зарегистрироваться
          </button>

          <div className="auth-footer">
            Уже есть аккаунт? <Link to="/login">Войти</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
