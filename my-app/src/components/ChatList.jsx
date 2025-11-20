import React, { useState } from "react";
import ChatContextMenu from "./ChatContextMenu";

export default function ChatList({
  chats,
  currentChat,
  onSelectChat,
  users,
  currentUserId,
  onActionChat, // ← ДОДАЛИ ЦЕ
}) {
  const [menu, setMenu] = useState(null);

  const getOtherUser = (chat) => {
    if (chat.type !== "direct" || !Array.isArray(chat.participantIds))
      return null;
    const otherId = chat.participantIds.find((id) => id !== currentUserId);
    if (!otherId) return null;
    return users.find((u) => u.id === otherId) || null;
  };

  const getTitle = (chat) => {
    const other = getOtherUser(chat);
    return other ? other.displayName : chat.name;
  };

  const getAvatar = (chat) => {
    const other = getOtherUser(chat);
    return other?.avatarUrl || "";
  };

  const getLastLine = (chat) => {
    const lm = chat.lastMessage;
    if (!lm) return "Нет сообщений";
    if (lm.type === "text") return lm.content;
    if (lm.type === "image") return "Фото";
    if (lm.type === "audio") return "Голосове повідомлення";
    if (lm.type === "video") return "Відео";
    if (lm.type === "file") return "Файл";
    return "Повідомлення";
  };

  return (
    <div className="chat-list">
      {chats.map((chat) => {
        const isActive = currentChat && currentChat.id === chat.id;
        const unread = chat.unreadCount || 0;

        return (
          <button
            key={chat.id}
            className={"chat-list-item" + (isActive ? " active" : "")}
            onClick={() => onSelectChat(chat)}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenu({
                x: e.clientX,
                y: e.clientY,
                chat,
              });
            }}
          >
            <div className="chat-avatar-wrapper">
              {getAvatar(chat) ? (
                <img
                  src={getAvatar(chat)}
                  alt={getTitle(chat)}
                  className="chat-avatar"
                />
              ) : (
                <div className="chat-avatar placeholder">
                  {getTitle(chat).slice(0, 1).toUpperCase()}
                </div>
              )}
              {unread > 0 && (
                <span className="chat-unread-badge">{unread}</span>
              )}
            </div>

            <div className="chat-list-text">
              <div className="chat-list-title">
                {getTitle(chat)}
                {chat.isPinned && (
                  <span style={{ marginLeft: "6px", color: "#2563eb" }}>
                    📌
                  </span>
                )}
              </div>
              <div className="chat-list-last">{getLastLine(chat)}</div>
            </div>
          </button>
        );
      })}

      {menu && (
        <ChatContextMenu
          x={menu.x}
          y={menu.y}
          chat={menu.chat}
          onClose={() => setMenu(null)}
          onAction={(action) => {
            if (typeof onActionChat === "function") {
              onActionChat(action, menu.chat);
            }
            setMenu(null);
          }}
        />
      )}
    </div>
  );
}
