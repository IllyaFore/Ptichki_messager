import React, { useState } from "react";
import api from "../api.js";

export default function ChatSettingsModal({
  chat,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [name, setName] = useState(chat.name || "");
  const [isPinned, setIsPinned] = useState(!!chat.isPinned);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canRename = chat.type !== "direct";

  const handleSaveMain = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.patch(`/chats/${chat.id}`, {
        name: canRename ? name : undefined,
        isPinned,
      });
      onUpdated(res.data.chat);
    } catch (e) {
      setError(e.response?.data?.error || "Не удалось сохранить настройки");
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm("Очистить всю историю этого чата?")) return;
    setLoading(true);
    setError("");
    try {
      await api.post(`/chats/${chat.id}/clear`);
      onUpdated({ ...chat, lastMessage: null, unreadCount: 0 });
    } catch (e) {
      setError(e.response?.data?.error || "Не удалось очистить историю");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteChat = async () => {
    if (!window.confirm("Удалить чат полностью?")) return;
    setLoading(true);
    setError("");
    try {
      await api.delete(`/chats/${chat.id}`);
      onDeleted(chat.id);
    } catch (e) {
      setError(e.response?.data?.error || "Не удалось удалить чат");
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Настройки чата</h3>
          <button className="icon-plain" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-section">
          {canRename && (
            <label className="field">
              <span className="field-label">Имя чата</span>
              <input
                className="field-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}

          <label className="field checkbox-field">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
            />
            <span>Закрепить чат наверху</span>
          </label>

          <button
            className="primary-btn small"
            onClick={handleSaveMain}
            disabled={loading}
          >
            {loading ? "Сохранение..." : "Сохранить"}
          </button>

          {error && <div className="error">{error}</div>}
        </div>

        <div className="modal-section danger">
          <button
            className="secondary-btn small"
            onClick={handleClearHistory}
            disabled={loading}
          >
            Очистить историю
          </button>
          <button
            className="logout-btn small"
            onClick={handleDeleteChat}
            disabled={loading}
          >
            Удалить чат
          </button>
        </div>
      </div>
    </div>
  );
}
