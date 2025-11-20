import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  FiPaperclip,
  FiVolume2,
  FiCornerUpLeft,
  FiCopy,
  FiShare2,
  FiTrash2,
  FiCheckCircle,
  FiEdit3,
} from "react-icons/fi";

const REACTION_EMOJIS = ["👍", "❤️", "😂", "🔥", "😮"];

/* ---------- helper ---------- */
function formatTime(sec) {
  if (!sec || !isFinite(sec)) return "0:00";
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/* ---------- VOICE MESSAGE ---------- */

function VoiceMessage({ src, isOwn }) {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(1);

  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const rafRef = useRef(null);
  const [bars, setBars] = useState(() => Array(12).fill(10));

  const setupAnalyser = () => {
    if (!audioRef.current || audioContextRef.current) return;
    const AC = window.AudioContext || window.webkitAudioContext || undefined;
    if (!AC) return;

    const ctx = new AC();
    const source = ctx.createMediaElementSource(audioRef.current);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;

    source.connect(analyser);
    analyser.connect(ctx.destination);

    audioContextRef.current = ctx;
    analyserRef.current = analyser;
    dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
  };

  const startVisualizer = () => {
    if (!analyserRef.current || !dataArrayRef.current) return;
    const analyser = analyserRef.current;
    const data = dataArrayRef.current;
    const barCount = 12;

    const animate = () => {
      analyser.getByteTimeDomainData(data);
      const nextBars = [];
      for (let i = 0; i < barCount; i++) {
        const start = Math.floor((i * data.length) / barCount);
        const end = Math.floor(((i + 1) * data.length) / barCount);
        let sum = 0;
        for (let j = start; j < end; j++) {
          sum += Math.abs(data[j] - 128);
        }
        const avg = sum / Math.max(1, end - start);
        const height = 8 + (avg / 128) * 32;
        nextBars.push(height);
      }
      setBars(nextBars);
      rafRef.current = requestAnimationFrame(animate);
    };

    animate();
  };

  const stopVisualizer = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setBars((prev) => prev.map(() => 10));
  };

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      if (!audioContextRef.current) {
        setupAnalyser();
      }
      if (
        audioContextRef.current &&
        audioContextRef.current.state === "suspended"
      ) {
        try {
          await audioContextRef.current.resume();
        } catch {
          // ignore
        }
      }
      startVisualizer();
      audio.play();
    }
  };

  const toggleSpeed = () => {
    setSpeed((prev) => {
      if (prev === 1) return 1.5;
      if (prev === 1.5) return 2;
      return 1;
    });
  };

  const handleClose = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
    setCurrentTime(0);
    stopVisualizer();
  };

  const handleProgressClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const t = Math.max(0, Math.min(1, ratio)) * duration;
    audio.currentTime = t;
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => {
      setIsPlaying(false);
      stopVisualizer();
    };
    const onEnded = () => {
      setIsPlaying(false);
      stopVisualizer();
    };

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      stopVisualizer();
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const v = Math.max(0, Math.min(1, volume));
    audio.volume = v * v;
  }, [volume]);

  return (
    <div className={"voice-message " + (isOwn ? "own" : "")}>
      <audio
        ref={audioRef}
        src={src}
        style={{ display: "none" }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
      />
      <div className="voice-top-row">
        <button
          type="button"
          className="voice-play"
          onClick={togglePlay}
          title={isPlaying ? "Пауза" : "Відтворити"}
        >
          {isPlaying ? "⏸" : "▶"}
        </button>

        <div className="voice-main">
          <div className="voice-wave">
            {bars.map((h, i) => (
              <span
                key={i}
                className="voice-bar"
                style={{ height: `${h}px` }}
              />
            ))}
          </div>

          <div className="voice-progress" onClick={handleProgressClick}>
            <div className="voice-progress-bar">
              <div
                className="voice-progress-fill"
                style={{
                  width: duration ? `${(currentTime / duration) * 100}%` : "0%",
                }}
              />
            </div>
            <div className="voice-time">
              {formatTime(currentTime)} / {formatTime(duration)}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="voice-speed"
          onClick={toggleSpeed}
          title="Швидкість"
        >
          {speed}x
        </button>

        <button
          type="button"
          className="voice-close"
          onClick={handleClose}
          title="Зупинити"
        >
          ✕
        </button>
      </div>

      <div className="voice-bottom-row">
        <span className="voice-volume-icon">
          <FiVolume2 size={16} />
        </span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
        />
      </div>
    </div>
  );
}

/* ---------- VIDEO NOTE ---------- */

function VideoNoteBubble({ src, isOwn }) {
  const videoRef = useRef(null);

  const handleClick = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.muted) {
      v.muted = false;
      v.play().catch(() => {});
    } else {
      v.muted = true;
    }
  };

  return (
    <div className={"video-note-bubble " + (isOwn ? "own" : "")}>
      <video
        ref={videoRef}
        className="video-note"
        src={src}
        autoPlay
        loop
        muted
        playsInline
        onClick={handleClick}
      />
    </div>
  );
}

/* ---------- MAIN LIST ---------- */

export default function MessageList({
  messages,
  currentUserId,
  onDelete,
  onEditRequest,
  onReact,
  users,
  onReplyRequest,
  onAttachRequest,
}) {
  const bottomRef = useRef(null);
  const listRef = useRef(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [videoModalSrc, setVideoModalSrc] = useState(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // мап для replyTo
  const messageMap = useMemo(() => {
    const map = new Map();
    for (const m of messages) map.set(m.id, m);
    return map;
  }, [messages]);

  // клик по фону
  const handleBackgroundClick = () => {
    if (openMenuId) setOpenMenuId(null);
  };

  // клик вне списка
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        openMenuId &&
        listRef.current &&
        !listRef.current.contains(e.target)
      ) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [openMenuId]);

  // Esc закрывает меню
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && openMenuId) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [openMenuId]);

  return (
    <>
      <div
        className="message-list"
        ref={listRef}
        onClick={handleBackgroundClick}
      >
        {messages.map((m, index) => {
          const replyToMessage = m.replyToId
            ? messageMap.get(m.replyToId) || null
            : null;

          return (
            <MessageItem
              key={m.id}
              message={m}
              index={index}
              messagesCount={messages.length}
              isOwn={m.userId === currentUserId}
              onDelete={onDelete}
              onEditRequest={onEditRequest}
              onReact={onReact}
              users={users}
              isMenuOpen={openMenuId === m.id}
              onOpenMenu={(id) => setOpenMenuId(id)}
              onCloseMenu={() => setOpenMenuId(null)}
              onOpenVideo={setVideoModalSrc}
              onReplyRequest={onReplyRequest}
              onAttachRequest={onAttachRequest}
              replyToMessage={replyToMessage}
            />
          );
        })}
        <div ref={bottomRef} />
      </div>

      {videoModalSrc && (
        <div
          className="video-modal-backdrop"
          onClick={() => setVideoModalSrc(null)}
        >
          <div className="video-modal" onClick={(e) => e.stopPropagation()}>
            <video src={videoModalSrc} controls autoPlay />
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- MESSAGE ITEM ---------- */

function MessageItem({
  message,
  index,
  messagesCount,
  isOwn,
  onDelete,
  onEditRequest,
  onReact,
  users,
  isMenuOpen,
  onOpenMenu,
  onCloseMenu,
  onOpenVideo,
  onReplyRequest,
  onAttachRequest,
  replyToMessage,
}) {
  const [menuPlacement, setMenuPlacement] = useState("above-right");
  const wrapperRef = useRef(null);

  const handleContextMenu = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;

      const spaceAbove = rect.top;
      const spaceBelow = viewportHeight - rect.bottom;
      const MENU_HEIGHT = 320;

      let vertical;
      if (index === 0) {
        vertical = "below";
      } else if (spaceBelow < MENU_HEIGHT && spaceAbove > spaceBelow) {
        vertical = "above";
      } else {
        vertical = "below";
      }

      const side = isOwn ? "left" : "right";
      setMenuPlacement(`${vertical}-${side}`);
    } else {
      setMenuPlacement(isOwn ? "below-left" : "below-right");
    }

    onOpenMenu(message.id);
  };

  const handleClick = () => {
    if (isMenuOpen) onCloseMenu();
  };

  const renderContent = () => {
    if (message.type === "image") {
      return <img src={message.content} alt="фото" className="message-image" />;
    }
    if (message.type === "video") {
      return (
        <video
          className="message-video"
          src={message.content}
          onClick={() => onOpenVideo(message.content)}
        />
      );
    }
    if (message.type === "file") {
      return (
        <a
          href={message.content}
          className="message-file"
          target="_blank"
          rel="noreferrer"
        >
          📎 Файл
        </a>
      );
    }
    if (message.type === "audio") {
      return <VoiceMessage src={message.content} isOwn={isOwn} />;
    }
    if (message.type === "videoNote") {
      return <VideoNoteBubble src={message.content} isOwn={isOwn} />;
    }
    return <span>{message.content}</span>;
  };

  const groupedReactions = (message.reactions || []).reduce((acc, r) => {
    acc[r.emoji] = (acc[r.emoji] || 0) + 1;
    return acc;
  }, {});
  const hasReactions = Object.keys(groupedReactions).length > 0;

  const readBy = Array.isArray(message.readBy) ? message.readBy : [];
  const readByOthers = readBy.filter((id) => id !== message.userId);
  const hasRead = readByOthers.length > 0;

  const timeText = new Date(message.createdAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  const handleReactClick = (emoji) => {
    onReact(message, emoji);
    onCloseMenu();
  };

  const handleEdit = () => {
    onEditRequest(message);
    onCloseMenu();
  };

  const handleDelete = () => {
    onDelete(message.id);
    onCloseMenu();
  };

  const handleReply = () => {
    onReplyRequest?.(message);
    onCloseMenu();
  };

  const handleAttach = () => {
    onAttachRequest?.(message);
    onCloseMenu();
  };

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && message.content) {
        await navigator.clipboard.writeText(message.content);
      }
    } catch (e) {
      console.error("Не вдалося скопіювати текст", e);
    }
    onCloseMenu();
  };

  const handleForward = () => {
    alert("Пересилання повідомлень ще не реалізоване 🙂");
    onCloseMenu();
  };

  const handleSelect = () => {
    alert("Режим вибору повідомлень ще не реалізований 🙂");
    onCloseMenu();
  };

  return (
    <div
      className={"message-item " + (isOwn ? "own" : "")}
      id={`msg-${message.id}`}
      onContextMenu={handleContextMenu}
      onClick={handleClick}
    >
      <div className="message-wrapper" ref={wrapperRef}>
        <div
          className={"message-bubble" + (hasReactions ? " has-reactions" : "")}
        >
          {replyToMessage && (
            <div
              className="reply-preview"
              onClick={() => {
                const el = document.getElementById(`msg-${replyToMessage.id}`);
                if (el) {
                  el.scrollIntoView({ behavior: "smooth", block: "center" });
                  el.classList.add("message-highlight");
                  setTimeout(() => {
                    el.classList.remove("message-highlight");
                  }, 800);
                }
              }}
            >
              <div className="reply-author">
                {(users.find((u) => u.id === replyToMessage.userId) || {})
                  .displayName || "Користувач"}
              </div>
              <div className="reply-text">
                {replyToMessage.type === "text"
                  ? (replyToMessage.content || "").slice(0, 80) +
                    (replyToMessage.content &&
                    replyToMessage.content.length > 80
                      ? "…"
                      : "")
                  : "Медіаповідомлення"}
              </div>
            </div>
          )}
          {renderContent()}
          <div className="message-footer">
            <span className="time">{timeText}</span>
            {isOwn && (
              <span className={"msg-status " + (hasRead ? "read" : "sent")}>
                {hasRead ? "✔✔" : "✔"}
              </span>
            )}
          </div>
          {hasReactions && (
            <div className="reaction-mini">
              {Object.entries(groupedReactions).map(([emoji, count]) => (
                <span
                  key={emoji}
                  className="reaction-mini-emoji"
                  onClick={(e) => {
                    e.stopPropagation(); // щоб не відкривався контекст-меню / не клікалось повідомлення
                    handleReactClick(emoji); // та сама логіка, що в меню реакцій
                  }}
                >
                  {emoji} {count > 1 ? count : ""}
                </span>
              ))}
            </div>
          )}
        </div>

        {isMenuOpen && (
          <div
            className={`message-menu ${menuPlacement}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="message-menu-reactions">
              {REACTION_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="message-menu-reaction-btn"
                  onClick={() => handleReactClick(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <div className="message-menu-divider" />

            <button
              type="button"
              className="message-menu-item"
              onClick={handleReply}
            >
              <FiCornerUpLeft className="message-menu-icon" />
              <span>Відповісти</span>
            </button>

            <button
              type="button"
              className="message-menu-item"
              onClick={handleAttach}
            >
              <FiPaperclip className="message-menu-icon" />
              <span>Прикріпити</span>
            </button>

            <button
              type="button"
              className="message-menu-item"
              onClick={handleCopy}
            >
              <FiCopy className="message-menu-icon" />
              <span>Копіювати текст</span>
            </button>

            <button
              type="button"
              className="message-menu-item"
              onClick={handleEdit}
            >
              <FiEdit3 className="message-menu-icon" />
              <span>Редагувати</span>
            </button>

            <button
              type="button"
              className="message-menu-item"
              onClick={handleForward}
            >
              <FiShare2 className="message-menu-icon" />
              <span>Переслати</span>
            </button>

            <button
              type="button"
              className="message-menu-item danger"
              onClick={handleDelete}
            >
              <FiTrash2 className="message-menu-icon" />
              <span>Видалити</span>
            </button>

            <button
              type="button"
              className="message-menu-item"
              onClick={handleSelect}
            >
              <FiCheckCircle className="message-menu-icon" />
              <span>Вибрати</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
