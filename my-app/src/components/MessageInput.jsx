import React, { useEffect, useRef, useState, useImperativeHandle } from "react";
import AudioRecorder from "./AudioRecorder.jsx";
import { FiPlusCircle, FiVideo, FiSend, FiX } from "react-icons/fi";

/* ===== Відеокружок ===== */

function VideoNoteRecorder({ onRecorded, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const [recording, setRecording] = useState(false);
  const [hasVideo, setHasVideo] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: true,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (e) {
        console.error("Не удалось открыть камеру", e);
        onClose();
      }
    })();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [onClose, previewUrl]);

  const startRecording = () => {
    if (!streamRef.current) return;
    const rec = new MediaRecorder(streamRef.current, {
      mimeType: "video/webm",
    });
    mediaRecorderRef.current = rec;
    chunksRef.current = [];

    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      chunksRef.current = [];
      if (blob.size === 0) return;
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      setHasVideo(true);
    };

    rec.start();
    setRecording(true);
    setHasVideo(false);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl("");
    }
  };

  const stopRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    }
    setRecording(false);
  };

  const handleSend = () => {
    if (!previewUrl) return;
    fetch(previewUrl)
      .then((res) => res.blob())
      .then((blob) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result;
          onRecorded && onRecorded(base64);
          onClose();
        };
        reader.readAsDataURL(blob);
      });
  };

  return (
    <div className="video-note-recorder-backdrop" onClick={onClose}>
      <div className="video-note-recorder" onClick={(e) => e.stopPropagation()}>
        <div className="video-note-header">
          <span>Відеокружок</span>
          <button
            type="button"
            className="icon-btn"
            title="Закрити"
            onClick={onClose}
          >
            <FiX size={16} />
          </button>
        </div>

        <div className="video-note-preview-wrapper">
          {!hasVideo ? (
            <video
              ref={videoRef}
              className="video-note-preview"
              autoPlay
              muted
            />
          ) : (
            <video
              className="video-note-preview"
              src={previewUrl}
              autoPlay
              loop
            />
          )}
        </div>

        <div className="video-note-controls">
          {!recording ? (
            <button
              type="button"
              className="primary-btn"
              onClick={startRecording}
            >
              Записати
            </button>
          ) : (
            <button
              type="button"
              className="primary-btn outline"
              onClick={stopRecording}
            >
              Зупинити
            </button>
          )}

          <button
            type="button"
            className="primary-btn"
            onClick={handleSend}
            disabled={!hasVideo}
          >
            Відправити
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===== Основний input (forwardRef) ===== */

const MessageInput = React.forwardRef(
  (
    { onSend, editingMessage, onCancelEdit, onUpdate, replyTo, onCancelReply },
    ref
  ) => {
    const [text, setText] = useState("");
    const [isRecording, setIsRecording] = useState(false);
    const stopRecordingRef = useRef(null);
    const [videoNoteOpen, setVideoNoteOpen] = useState(false);
    const fileInputRef = useRef(null);
    const inputRef = useRef(null);

    useImperativeHandle(ref, () => ({
      focusInput: () => {
        inputRef.current?.focus();
      },
      openFileDialog: () => {
        fileInputRef.current?.click();
      },
    }));

    useEffect(() => {
      if (editingMessage) {
        setText(editingMessage.content || "");
      } else {
        setText("");
      }
    }, [editingMessage]);

    const handleSubmit = async (e) => {
      e.preventDefault();

      if (isRecording) {
        if (stopRecordingRef.current) {
          stopRecordingRef.current();
        }
        return;
      }

      if (!text.trim()) return;

      if (editingMessage) {
        await onUpdate(editingMessage.id, text.trim());
        return;
      }

      const extra = replyTo ? { replyToId: replyTo.id } : {};
      onSend("text", text.trim(), extra);
      setText("");
      if (replyTo) onCancelReply();
    };

    const sendAsBase64 = (file, type) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result;
        const extra = replyTo ? { replyToId: replyTo.id } : {};
        onSend(type, base64, extra);
        if (replyTo) onCancelReply();
      };
      reader.readAsDataURL(file);
    };

    const handlePlusChange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      if (file.type.startsWith("image/")) {
        sendAsBase64(file, "image");
      } else if (file.type.startsWith("video/")) {
        sendAsBase64(file, "video");
      } else {
        sendAsBase64(file, "file");
      }

      e.target.value = "";
    };

    const handleVideoNoteRecorded = (base64) => {
      const extra = replyTo ? { replyToId: replyTo.id } : {};
      onSend("videoNote", base64, extra);
      if (replyTo) onCancelReply();
    };

    const handleRecordedAudio = (base64) => {
      const extra = replyTo ? { replyToId: replyTo.id } : {};
      onSend("audio", base64, extra);
      if (replyTo) onCancelReply();
    };

    const handleRecordingChange = (recording, stopFn) => {
      setIsRecording(recording);
      if (typeof stopFn === "function") {
        stopRecordingRef.current = stopFn;
      }
    };

    const handleCancelEdit = () => {
      setText("");
      onCancelEdit();
    };

    return (
      <>
        {videoNoteOpen && (
          <VideoNoteRecorder
            onRecorded={handleVideoNoteRecorded}
            onClose={() => setVideoNoteOpen(false)}
          />
        )}

        <form className="message-input-form" onSubmit={handleSubmit}>
          {/* банер редагування */}
          {editingMessage && (
            <div className="edit-banner">
              <span>Редагування повідомлення</span>
              <button
                type="button"
                className="icon-plain"
                onClick={handleCancelEdit}
                title="Скасувати редагування"
              >
                ✕
              </button>
            </div>
          )}

          {/* банер відповіді */}
          {!editingMessage && replyTo && (
            <div className="edit-banner">
              <div>
                <div>Відповідь на повідомлення</div>
                <div className="small-muted">
                  {replyTo.type === "text"
                    ? (replyTo.content || "").slice(0, 60) +
                      (replyTo.content && replyTo.content.length > 60
                        ? "…"
                        : "")
                    : "Медіаповідомлення"}
                </div>
              </div>
              <button
                type="button"
                className="icon-plain"
                onClick={onCancelReply}
                title="Скасувати відповідь"
              >
                ✕
              </button>
            </div>
          )}

          <div className="message-input-row">
            {/* плюсик */}
            <button
              type="button"
              className="icon-btn"
              title="Файли та медіа"
              onClick={() =>
                fileInputRef.current && fileInputRef.current.click()
              }
            >
              <FiPlusCircle size={18} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*,audio/*,application/*"
              onChange={handlePlusChange}
              style={{ display: "none" }}
            />

            {/* відеокружок */}
            <button
              type="button"
              className="icon-btn"
              title="Відеокружок"
              onClick={() => setVideoNoteOpen(true)}
            >
              <FiVideo size={18} />
            </button>

            {/* голосове */}
            <AudioRecorder
              onRecorded={handleRecordedAudio}
              onRecordingChange={handleRecordingChange}
            />

            {/* поле вводу / індикатор запису */}
            {isRecording ? (
              <div className="message-input recording-mode">
                <span>Запис голосового…</span>
                <div className="recording-dots">
                  <span className="dot" />
                  <span className="dot" />
                  <span className="dot" />
                </div>
              </div>
            ) : (
              <input
                ref={inputRef}
                className="message-input"
                placeholder="Написати повідомлення..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            )}

            <button type="submit" className="primary-btn send-btn">
              {editingMessage ? (
                "Зберегти"
              ) : isRecording ? (
                "Завершити"
              ) : (
                <FiSend size={18} />
              )}
            </button>
          </div>
        </form>
      </>
    );
  }
);

export default MessageInput;
