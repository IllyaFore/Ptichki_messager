import React, { useEffect, useState, useRef, useMemo } from "react";
import api from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";

import ChatList from "../components/ChatList.jsx";
import MessageList from "../components/MessageList.jsx";
import MessageInput from "../components/MessageInput.jsx";
import ProfileBar from "../components/ProfileBar.jsx";
import ProfilePanel from "../components/ProfilePanel.jsx";
import ChatSettingsModal from "../components/ChatSettingsModal.jsx";
import OtherProfileModal from "../components/OtherProfileModal.jsx";
import { FiPhone, FiVideo, FiMoreVertical } from "react-icons/fi";

// ---- сортировка чатов ----
function sortChats(list) {
  const arr = [...list];
  return arr.sort((a, b) => {
    const ap = a.isPinned ? 1 : 0;
    const bp = b.isPinned ? 1 : 0;
    if (ap !== bp) return bp - ap;

    const at = a.lastMessage?.createdAt;
    const bt = b.lastMessage?.createdAt;
    if (!at && !bt) return 0;
    if (!at) return 1;
    if (!bt) return -1;
    return new Date(bt) - new Date(at);
  });
}

export default function ChatPage() {
  const { user, logout, setUser } = useAuth();

  const [chats, setChats] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  const [editingMessage, setEditingMessage] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [pinnedMessage, setPinnedMessage] = useState(null);

  const [profileOpen, setProfileOpen] = useState(false);

  const [userSearch, setUserSearch] = useState("");
  const [userSearchError, setUserSearchError] = useState("");

  const [chatSettingsChat, setChatSettingsChat] = useState(null);
  const [otherProfileUser, setOtherProfileUser] = useState(null);

  const messageInputRef = useRef(null);

  // ---------- загрузка чатов ----------
  useEffect(() => {
    async function loadChats() {
      setLoadingChats(true);
      try {
        const res = await api.get("/chats");
        setChats(sortChats(res.data.chats));
        setCurrentChat(null);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingChats(false);
      }
    }
    loadChats();
  }, []);

  // ---------- загрузка пользователей ----------
  useEffect(() => {
    async function loadUsers() {
      setLoadingUsers(true);
      try {
        const res = await api.get("/users");
        setUsers(res.data.users);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingUsers(false);
      }
    }
    loadUsers();
  }, []);

  // ---------- загрузка сообщений выбранного чата ----------
  useEffect(() => {
    if (!currentChat) {
      setMessages([]);
      setPinnedMessage(null);
      return;
    }

    async function loadMessages() {
      setLoadingMessages(true);
      try {
        const res = await api.get(`/chats/${currentChat.id}/messages`);
        const msgs = res.data.messages;
        setMessages(msgs);

        // після завантаження повідомлень — виставляємо pinned з БД
        if (currentChat.pinnedMessageId) {
          const pinned = msgs.find((m) => m.id === currentChat.pinnedMessageId);
          setPinnedMessage(pinned || null);
        } else {
          setPinnedMessage(null);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingMessages(false);
      }
    }
    loadMessages();
  }, [currentChat]);

  // ---------- утилиты ----------

  const getChatOtherUser = (chat) => {
    if (
      !chat ||
      chat.type !== "direct" ||
      !Array.isArray(chat.participantIds)
    ) {
      return null;
    }
    const otherId = chat.participantIds.find((id) => id !== user.id) || user.id;
    return users.find((u) => u.id === otherId) || null;
  };

  const handleSelectChat = (chat) => {
    setCurrentChat(chat);
    setPinnedMessage(null);
    setReplyTo(null);
    setEditingMessage(null);

    setChats((prev) =>
      sortChats(
        prev.map((c) => (c.id === chat.id ? { ...c, unreadCount: 0 } : c))
      )
    );
  };

  // ---------- отправка сообщения ----------
  const handleSendMessage = async (type, content, extra = {}) => {
    if (!currentChat) return;
    if (type === "text" && !content.trim()) return;

    const res = await api.post(`/chats/${currentChat.id}/messages`, {
      type,
      content,
      ...extra,
    });

    const message = res.data.message;
    setMessages((prev) => [...prev, message]);

    if (replyTo) setReplyTo(null);
    if (editingMessage) setEditingMessage(null);

    setChats((prev) =>
      sortChats(
        prev.map((c) =>
          c.id === currentChat.id
            ? {
                ...c,
                lastMessage: {
                  id: message.id,
                  type: message.type,
                  content: message.type === "text" ? message.content : "",
                  createdAt: message.createdAt,
                },
              }
            : c
        )
      )
    );
  };

  // ---------- удаление / редактирование / реакции ----------

  const handleDeleteMessage = async (messageId) => {
    await api.delete(`/messages/${messageId}`);
    setMessages((prev) => prev.filter((m) => m.id !== messageId));

    if (pinnedMessage && pinnedMessage.id === messageId) {
      setPinnedMessage(null);
      // очищаємо pinnedMessageId у чаті
      setChats((prev) =>
        prev.map((c) =>
          c.id === currentChat?.id ? { ...c, pinnedMessageId: null } : c
        )
      );
      setCurrentChat((prev) =>
        prev ? { ...prev, pinnedMessageId: null } : prev
      );
      try {
        if (currentChat) {
          await api.patch(`/chats/${currentChat.id}`, {
            pinnedMessageId: null,
          });
        }
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleEditRequest = (message) => {
    setReplyTo(null);
    setEditingMessage(message);
    messageInputRef.current?.focusInput?.();
  };

  const handleUpdateMessage = async (messageId, newText) => {
    const res = await api.patch(`/messages/${messageId}`, {
      content: newText,
    });
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? res.data.message : m))
    );
    setEditingMessage(null);

    setChats((prev) =>
      prev.map((c) =>
        c.lastMessage && c.lastMessage.id === messageId
          ? {
              ...c,
              lastMessage: {
                ...c.lastMessage,
                content: newText,
              },
            }
          : c
      )
    );
  };

  const handleReactToMessage = async (message, emoji) => {
    const res = await api.post(`/messages/${message.id}/reactions`, { emoji });
    setMessages((prev) =>
      prev.map((m) => (m.id === message.id ? res.data.message : m))
    );
  };

  // ---------- Reply / Pin ----------

  const handleReplyRequest = (message) => {
    setEditingMessage(null);
    setReplyTo(message);
    messageInputRef.current?.focusInput?.();
  };

  const handleAttachRequest = async (message) => {
    if (!currentChat) return;

    setPinnedMessage(message);

    // оновлюємо чат в стейті
    setChats((prev) =>
      prev.map((c) =>
        c.id === currentChat.id ? { ...c, pinnedMessageId: message.id } : c
      )
    );
    setCurrentChat((prev) =>
      prev ? { ...prev, pinnedMessageId: message.id } : prev
    );

    try {
      await api.patch(`/chats/${currentChat.id}`, {
        pinnedMessageId: message.id,
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleUnpin = async () => {
    if (!currentChat) return;
    setPinnedMessage(null);

    setChats((prev) =>
      prev.map((c) =>
        c.id === currentChat.id ? { ...c, pinnedMessageId: null } : c
      )
    );
    setCurrentChat((prev) =>
      prev ? { ...prev, pinnedMessageId: null } : prev
    );

    try {
      await api.patch(`/chats/${currentChat.id}`, { pinnedMessageId: null });
    } catch (e) {
      console.error(e);
    }
  };

  // ---------- открытие диалога по логину ----------

  const handleOpenDirectChat = async (otherUser) => {
    try {
      const res = await api.post("/chats/direct", { userId: otherUser.id });
      const chat = res.data.chat;

      setChats((prev) => {
        const exists = prev.find((c) => c.id === chat.id);
        if (exists) {
          handleSelectChat(exists);
          return prev;
        }
        const next = sortChats([...prev, chat]);
        return next;
      });

      setCurrentChat(chat);
    } catch (err) {
      console.error(err);
      alert("Не удалось открыть чат с пользователем");
    }
  };

  const handleCreateChatByLogin = () => {
    const login = userSearch.trim();
    setUserSearchError("");
    if (!login) return;

    const found = users.find((u) => u.username === login);
    if (!found) {
      setUserSearchError("Пользователь не найден");
      return;
    }
    handleOpenDirectChat(found);
  };

  const handleUserSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleCreateChatByLogin();
    }
  };

  const getChatTitle = (chat) => {
    if (!chat) return "";
    if (chat.type === "direct" && Array.isArray(chat.participantIds)) {
      const otherId =
        chat.participantIds.find((id) => id !== user.id) || user.id;
      const other = users.find((u) => u.id === otherId);
      return other ? other.displayName : "Чат";
    }
    return chat.name;
  };

  const handleOpenChatSettings = (chat) => {
    setChatSettingsChat(chat);
  };

  const onActionChat = async (action, chat) => {
    switch (action) {
      // -------------------------
      // 1. ВІДКРИТИ В НОВІЙ ВКЛАДЦІ
      // -------------------------
      case "openInNewTab":
        window.open(`/chat/${chat.id}`, "_blank");
        break;

      // -------------------------
      // 2. ЗАКРІПИТИ / ВІДКРІПИТИ
      // -------------------------
      case "pin":
        await api.patch(`/chats/${chat.id}`, { isPinned: true });
        setChats((prev) =>
          prev.map((c) => (c.id === chat.id ? { ...c, isPinned: true } : c))
        );
        break;

      case "unpin":
        await api.patch(`/chats/${chat.id}`, { isPinned: false });
        setChats((prev) =>
          prev.map((c) => (c.id === chat.id ? { ...c, isPinned: false } : c))
        );
        break;

      // -------------------------
      // 3. ПОЗНАЧИТИ ЯК ПРОЧИТАНЕ
      // -------------------------
      case "markRead":
        await api.post(`/chats/${chat.id}/read-all`);
        setChats((prev) =>
          prev.map((c) => (c.id === chat.id ? { ...c, unreadCount: 0 } : c))
        );
        break;

      // -------------------------
      // 4. ПОЗНАЧИТИ ЯК НЕПРОЧИТАНЕ
      // -------------------------
      case "markUnread":
        await api.post(`/chats/${chat.id}/mark-unread`);
        setChats((prev) =>
          prev.map((c) => (c.id === chat.id ? { ...c, unreadCount: 1 } : c))
        );
        break;

      // -------------------------
      // 5. АРХІВ / РОЗАРХІВ
      // -------------------------
      case "archive":
        await api.post(`/chats/${chat.id}/archive`);
        setChats((prev) =>
          prev.map((c) => (c.id === chat.id ? { ...c, isArchived: true } : c))
        );
        break;

      case "unarchive":
        await api.post(`/chats/${chat.id}/unarchive`);
        setChats((prev) =>
          prev.map((c) => (c.id === chat.id ? { ...c, isArchived: false } : c))
        );
        break;

      // -------------------------
      // 6. НАЛАШТУВАННЯ ЧАТУ
      // -------------------------
      case "settings":
        setChatSettingsChat(chat);
        break;

      // -------------------------
      // 7. БЛОКУВАННЯ КОРИСТУВАЧА
      // -------------------------
      case "block":
        if (
          !window.confirm(
            "Ви дійсно хочете заблокувати цього користувача? Він не зможе писати вам повідомлення та додавати вас у групи."
          )
        )
          return;

        await api.post(
          `/users/${chat.participantIds.find((id) => id !== user.id)}/block`
        );
        alert("Користувач заблокований");
        break;

      // -------------------------
      // 8. ВИДАЛИТИ ЧАТ (ПІДТВЕРДЖЕННЯ)
      // -------------------------
      case "delete":
        if (
          !window.confirm(
            "Видалити чат лише для вас? Історія у співрозмовника залишиться."
          )
        )
          return;

        await api.delete(`/chats/${chat.id}`);
        setChats((prev) => prev.filter((c) => c.id !== chat.id));
        if (currentChat && currentChat.id === chat.id) {
          setCurrentChat(null);
          setMessages([]);
        }
        break;

      default:
        break;
    }
  };


  const handleChatUpdated = (updatedChat) => {
    setChats((prev) => {
      const merged = prev.map((c) =>
        c.id === updatedChat.id ? { ...c, ...updatedChat } : c
      );
      return sortChats(merged);
    });

    if (currentChat && currentChat.id === updatedChat.id) {
      setCurrentChat((prev) => ({ ...prev, ...updatedChat }));
    }

    setChatSettingsChat(null);
  };

  const handleChatDeleted = (chatId) => {
    setChats((prev) => prev.filter((c) => c.id !== chatId));
    if (currentChat && currentChat.id === chatId) {
      setCurrentChat(null);
      setMessages([]);
      setPinnedMessage(null);
      setReplyTo(null);
      setEditingMessage(null);
    }
    setChatSettingsChat(null);
  };

  const handleVoiceCall = () => {
    alert("Голосові дзвінки ще не реалізовані 🙂");
  };

  const handleVideoCall = () => {
    alert("Відеодзвінки ще не реалізовані 🙂");
  };

  const otherUser = currentChat ? getChatOtherUser(currentChat) : null;

  const usersMap = useMemo(() => {
    const m = new Map();
    users.forEach((u) => m.set(u.id, u));
    return m;
  }, [users]);

  return (
    <div className="chat-layout">
      <aside className="sidebar">
        <ProfileBar user={user} onOpenProfile={() => setProfileOpen(true)} />
        <div className="sidebar-scroll">
          {/* поиск пользователя */}
          <div className="sidebar-section">
            <div className="sidebar-section-title">Найти пользователя</div>
            {loadingUsers ? (
              <div className="small-muted">Загрузка...</div>
            ) : (
              <>
                <div className="user-search">
                  <input
                    className="user-search-input"
                    placeholder="Логин пользователя"
                    value={userSearch}
                    onChange={(e) => {
                      setUserSearch(e.target.value);
                      setUserSearchError("");
                    }}
                    onKeyDown={handleUserSearchKeyDown}
                  />
                  <button
                    type="button"
                    className="user-search-plus"
                    title="Создать чат с этим логином"
                    onClick={handleCreateChatByLogin}
                  >
                    +
                  </button>
                </div>
                {userSearchError && (
                  <div className="user-search-error">{userSearchError}</div>
                )}
              </>
            )}
          </div>

          {/* список чатов */}
          <div className="sidebar-section">
            <div className="sidebar-section-title">Чаты</div>
            {loadingChats ? (
              <div className="small-muted">Загрузка чатов...</div>
            ) : (
              <ChatList
                chats={chats}
                currentChat={currentChat}
                onSelectChat={handleSelectChat}
                users={users}
                currentUserId={user.id}
                onActionChat={onActionChat} // ← ОЦЕ ДОДАЛИ
              />
            )}
          </div>
        </div>
      </aside>

      <main className="chat-main">
        {profileOpen && (
          <ProfilePanel
            user={user}
            onClose={() => setProfileOpen(false)}
            onUserUpdate={setUser}
            onLogout={logout}
          />
        )}

        {chatSettingsChat && (
          <ChatSettingsModal
            chat={chatSettingsChat}
            onClose={() => setChatSettingsChat(null)}
            onUpdated={handleChatUpdated}
            onDeleted={handleChatDeleted}
          />
        )}

        {otherProfileUser && (
          <OtherProfileModal
            user={otherProfileUser}
            onClose={() => setOtherProfileUser(null)}
          />
        )}

        <header className="chat-header">
          <div className="chat-header-left">
            {currentChat && otherUser && (
              <button
                className="chat-header-avatar-btn"
                onClick={() => setOtherProfileUser(otherUser)}
                title="Открыть профиль"
              >
                <img
                  src={otherUser.avatarUrl}
                  alt={otherUser.displayName}
                  className="chat-header-avatar"
                />
              </button>
            )}
            <div className="chat-header-title-block">
              <h2>
                {currentChat ? getChatTitle(currentChat) : "Выберите чат"}
              </h2>
              {otherUser && (
                <span className="chat-header-sub">@{otherUser.username}</span>
              )}
            </div>
          </div>

          {currentChat && (
            <div className="chat-header-right">
              <button
                className="icon-plain"
                title="Голосовий дзвінок"
                onClick={handleVoiceCall}
              >
                <FiPhone size={18} />
              </button>
              <button
                className="icon-plain"
                title="Відеодзвінок"
                onClick={handleVideoCall}
              >
                <FiVideo size={18} />
              </button>
              <button
                className="icon-plain"
                title="Налаштування чату"
                onClick={() => handleOpenChatSettings(currentChat)}
              >
                <FiMoreVertical size={18} />
              </button>
            </div>
          )}
        </header>

        {/* банер прикріпленного сообщения */}
        {currentChat && pinnedMessage && (
          <div
            className="pinned-banner"
            onClick={(e) => {
              // щоб клік по крестику не скролив
              if (e.target.closest(".pinned-close-btn")) return;
              const el = document.getElementById(`msg-${pinnedMessage.id}`);
              if (el) {
                el.scrollIntoView({ behavior: "smooth", block: "center" });
                el.classList.add("message-highlight");
                setTimeout(() => {
                  el.classList.remove("message-highlight");
                }, 2000);
              }
            }}
          >
            <span className="pinned-label">Прикріплене повідомлення</span>
            <span className="pinned-text">
              {pinnedMessage.type === "text"
                ? (pinnedMessage.content || "").slice(0, 80) +
                  (pinnedMessage.content && pinnedMessage.content.length > 80
                    ? "…"
                    : "")
                : "Медіаповідомлення"}
            </span>
            <button
              type="button"
              className="icon-plain pinned-close-btn"
              title="Відкріпити повідомлення"
              onClick={handleUnpin}
            >
              ✕
            </button>
          </div>
        )}

        <section className="chat-messages">
          {loadingMessages ? (
            <div className="center">Загрузка сообщений...</div>
          ) : currentChat ? (
            <MessageList
              messages={messages}
              currentUserId={user.id}
              onDelete={handleDeleteMessage}
              onEditRequest={handleEditRequest}
              onReact={handleReactToMessage}
              users={users}
              onReplyRequest={handleReplyRequest}
              onAttachRequest={handleAttachRequest}
            />
          ) : (
            <div className="center">Выберите чат слева</div>
          )}
        </section>

        {currentChat && (
          <footer className="chat-input">
            <MessageInput
              ref={messageInputRef}
              onSend={handleSendMessage}
              editingMessage={editingMessage}
              onCancelEdit={() => setEditingMessage(null)}
              onUpdate={handleUpdateMessage}
              replyTo={replyTo}
              onCancelReply={() => setReplyTo(null)}
            />
          </footer>
        )}
      </main>
    </div>
  );
}
