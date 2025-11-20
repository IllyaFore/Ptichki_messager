import React, { useEffect } from "react";
import "./ChatContextMenu.css";

export default function ChatContextMenu({ x, y, chat, onClose, onAction }) {
  // Закриваємо меню при кліку за межі
  useEffect(() => {
    const handler = () => onClose();
    window.addEventListener("click", handler);
    return () => window.removeEventListener("click", handler);
  }, [onClose]);

  return (
    <div
      className="chat-context-menu"
      style={{ top: y, left: x, position: "fixed" }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        className="chat-context-item"
        onClick={() => onAction("openInNewTab")}
      >
        Відкрити в новій вкладці
      </button>

      <div className="chat-context-divider" />

      {/* Закріпити / відкріпити */}
      <button
        className="chat-context-item"
        onClick={() => onAction(chat.isPinned ? "unpin" : "pin")}
      >
        {chat.isPinned ? "Відкріпити чат" : "Закріпити чат"}
      </button>

      {/* Прочитане / непрочитане */}
      <button
        className="chat-context-item"
        onClick={() =>
          onAction(chat.unreadCount > 0 ? "markRead" : "markUnread")
        }
      >
        {chat.unreadCount > 0
          ? "Позначити як прочитане"
          : "Позначити як непрочитане"}
      </button>

      {/* Архів */}
      <button
        className="chat-context-item"
        onClick={() => onAction(chat.isArchived ? "unarchive" : "archive")}
      >
        {chat.isArchived ? "Повернути з архіву" : "Перемістити в архів"}
      </button>

      <div className="chat-context-divider" />

      <button
        className="chat-context-item"
        onClick={() => onAction("settings")}
      >
        Налаштування чату…
      </button>

      {/* Тільки 1:1 */}
      {chat.type === "direct" && (
        <button
          className="chat-context-item danger"
          onClick={() => onAction("block")}
        >
          Заблокувати користувача…
        </button>
      )}

      {/* Тільки групи */}
      {chat.type === "group" && (
        <button
          className="chat-context-item danger"
          onClick={() => onAction("leaveGroup")}
        >
          Вийти з групи
        </button>
      )}

      <button
        className="chat-context-item danger"
        onClick={() => onAction("delete")}
      >
        Видалити чат…
      </button>
    </div>
  );
}
