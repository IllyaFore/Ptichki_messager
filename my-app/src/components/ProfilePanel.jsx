import React, { useEffect, useRef, useState } from "react";
import api from "../api.js";
import { useTheme } from "../theme/ThemeContext.jsx";
import { FiEdit2 } from "react-icons/fi";

export default function ProfilePanel({
  user,
  onClose,
  onUserUpdate,
  onLogout,
}) {
  const { theme, setTheme } = useTheme();

  // текущее состояние профиля (для отображения)
  const [displayName, setDisplayName] = useState(user.displayName || "");
  const [username, setUsername] = useState(user.username || "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [birthday, setBirthday] = useState(user.birthday || "");

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passMessage, setPassMessage] = useState("");

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // показывать ли модальное окно редактирования
  const [editOpen, setEditOpen] = useState(false);

  const fileInputRef = useRef(null);
  const modalFileInputRef = useRef(null);

  // закрытие профиля по ESC
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleThemeChange = (e) => {
    setTheme(e.target.value);
  };

  // сохранить профиль (используем в модалке)
  const saveProfile = async (payload) => {
    setError("");
    setInfo("");
    try {
      const res = await api.patch("/me", payload);
      const u = res.data.user;
      onUserUpdate(u);
      setDisplayName(u.displayName || "");
      setUsername(u.username || "");
      setAvatarUrl(u.avatarUrl);
      setBirthday(u.birthday || "");
      setInfo("Профіль збережено");
    } catch (e) {
      setError(e.response?.data?.error || "Не вдалося зберегти профіль");
    }
  };

  // смена пароля
  const changePassword = async (e) => {
    e.preventDefault();
    setPassMessage("");
    if (!oldPassword || !newPassword) {
      setPassMessage("Введіть старий і новий пароль");
      return;
    }
    try {
      await api.patch("/me/password", { oldPassword, newPassword });
      setPassMessage("Пароль змінено");
      setOldPassword("");
      setNewPassword("");
    } catch (err) {
      setPassMessage(err.response?.data?.error || "Помилка зміни паролю");
    }
  };

  // загрузка аватарки из модалки
  const handleModalAvatarFile = (e, draftSetter) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      draftSetter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // ---------- Рендер ----------

  // модалка редактирования (форма)
  const EditModal = () => {
    const [draftName, setDraftName] = useState(displayName);
    const [draftUsername, setDraftUsername] = useState(username);
    const [draftBirthday, setDraftBirthday] = useState(birthday || "");
    const [draftAvatar, setDraftAvatar] = useState(avatarUrl);
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
      setSaving(true);
      await saveProfile({
        displayName: draftName,
        username: draftUsername,
        birthday: draftBirthday || "",
        avatarUrl: draftAvatar,
      });
      setSaving(false);
      setEditOpen(false);
    };

    return (
      <div className="modal-backdrop" onClick={() => setEditOpen(false)}>
        <div
          className="modal profile-edit-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-header">
            <h3>Редагувати профіль</h3>
            <button className="icon-plain" onClick={() => setEditOpen(false)}>
              ✕
            </button>
          </div>
          <div className="modal-section">
            <div className="profile-main-row">
              <button
                className="avatar-button large avatar-editable"
                onClick={() => modalFileInputRef.current?.click()}
              >
                <img
                  className="avatar large"
                  src={draftAvatar}
                  alt={draftName || draftUsername}
                />
              </button>
              <input
                type="file"
                accept="image/*"
                ref={modalFileInputRef}
                style={{ display: "none" }}
                onChange={(e) => handleModalAvatarFile(e, setDraftAvatar)}
              />

              <div className="profile-main-fields">
                <label className="field">
                  <span className="field-label">Імʼя</span>
                  <input
                    className="field-input"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Імʼя користувача</span>
                  <input
                    className="field-input"
                    value={draftUsername}
                    onChange={(e) => setDraftUsername(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Дата народження</span>
                  <input
                    className="field-input"
                    type="date"
                    value={draftBirthday}
                    onChange={(e) => setDraftBirthday(e.target.value)}
                  />
                </label>
              </div>
            </div>
          </div>
          <div className="modal-section">
            <div className="inline-edit-actions">
              <button
                type="button"
                className="secondary-btn small"
                onClick={() => setEditOpen(false)}
              >
                Скасувати
              </button>
              <button
                type="button"
                className="primary-btn small"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? "Збереження..." : "Зберегти"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="profile-panel">
      <div className="profile-panel-inner">
        <div className="profile-panel-header">
          <h3>Профіль</h3>
          <div className="profile-header-actions">
            <button
              className="icon-plain"
              title="Редагувати профіль"
              onClick={() => setEditOpen(true)}
            >
              <FiEdit2 size={18} />
            </button>

            <button className="icon-plain" onClick={onClose} title="Закрити">
              ✕
            </button>
          </div>
        </div>

        {/* Інформація, яку бачать інші */}
        <div className="profile-panel-section">
          <h4>Інформація</h4>
          <div className="profile-main-row">
            <div className="avatar-button large">
              <img
                className="avatar large"
                src={avatarUrl}
                alt={displayName || username}
              />
            </div>
            <div className="profile-main-fields">
              <div className="profile-view-field">
                <span className="field-label">Імʼя</span>
                <span className="profile-view-value">{displayName || "—"}</span>
              </div>
              <div className="profile-view-field">
                <span className="field-label">Імʼя користувача</span>
                <span className="profile-view-value">@{username}</span>
              </div>
              <div className="profile-view-field">
                <span className="field-label">Дата народження</span>
                <span className="profile-view-value">
                  {birthday || "Не вказано"}
                </span>
              </div>
            </div>
          </div>

          {error && (
            <div className="error" style={{ marginTop: 6 }}>
              {error}
            </div>
          )}
          {info && !error && (
            <div className="small-muted" style={{ marginTop: 4 }}>
              {info}
            </div>
          )}
        </div>

        {/* Тема */}
        <div className="profile-panel-section">
          <h4>Тема месенджера</h4>
          <div className="theme-row">
            <label className="theme-option">
              <input
                type="radio"
                name="theme"
                value="light"
                checked={theme === "light"}
                onChange={handleThemeChange}
              />
              <span>Світла</span>
            </label>
            <label className="theme-option">
              <input
                type="radio"
                name="theme"
                value="dark"
                checked={theme === "dark"}
                onChange={handleThemeChange}
              />
              <span>Темна</span>
            </label>
          </div>
        </div>

        {/* Пароль */}
        <div className="profile-panel-section">
          <h4>Зміна паролю</h4>
          <form className="password-form" onSubmit={changePassword}>
            <label className="field">
              <span className="field-label">Старий пароль</span>
              <input
                className="field-input"
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">Новий пароль</span>
              <input
                className="field-input"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>
            {passMessage && (
              <div className="small-muted password-message">{passMessage}</div>
            )}
            <button type="submit" className="primary-btn outline">
              Оновити пароль
            </button>
          </form>
        </div>

        <button className="logout-btn" onClick={onLogout}>
          Вийти з акаунту
        </button>
      </div>

      {editOpen && <EditModal />}
    </div>
  );
}
