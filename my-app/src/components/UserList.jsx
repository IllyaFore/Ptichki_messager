import React from "react";

export default function UserList({ users, currentUserId, onOpenChat }) {
  const visibleUsers = users.filter((u) => u.id !== currentUserId);

  if (!visibleUsers.length) {
    return <div className="empty-text">Пользователи не найдены</div>;
  }

  return (
    <ul className="user-list">
      {visibleUsers.map((u) => (
        <li key={u.id} className="user-list-item">
          <div className="user-list-left">
            <img
              className="user-avatar"
              src={u.avatarUrl}
              alt={u.displayName}
            />
            <div className="user-list-info">
              <div className="user-list-name">{u.displayName}</div>
              <div className="user-list-username">@{u.username}</div>
            </div>
          </div>

          <button
            type="button"
            className="user-add-chat-btn"
            title="Создать чат"
            onClick={() => onOpenChat(u)}
          >
            +
          </button>
        </li>
      ))}
    </ul>
  );
}
