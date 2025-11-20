import React, { useRef, useState } from "react";
import { FiMic, FiX } from "react-icons/fi";

export default function AudioRecorder({ onRecorded, onRecordingChange }) {
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        chunksRef.current = [];
        if (blob.size === 0) return; // отмена без отправки
        const reader = new FileReader();
        reader.onloadend = () => {
          onRecorded && onRecorded(reader.result);
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorder.start();
      setRecording(true);
      onRecordingChange && onRecordingChange(true, stopRecordingInternal);
    } catch (e) {
      console.error("Не удалось стартовать запись", e);
    }
  };

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const stopRecordingInternal = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (rec.state !== "inactive") {
      rec.stop();
    }
    mediaRecorderRef.current = null;
    stopStream();
    setRecording(false);
    onRecordingChange && onRecordingChange(false);
  };

  // отмена: просто стоп без отправки аудио
  const cancelRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.onstop = null; // убираем обработчик, чтобы не отправлять
      rec.stop();
    }
    mediaRecorderRef.current = null;
    stopStream();
    setRecording(false);
    onRecordingChange && onRecordingChange(false);
  };

  const toggleRecording = () => {
    if (recording) {
      stopRecordingInternal();
    } else {
      startRecording();
    }
  };

  return (
    <div className="audio-recorder">
      <button
        type="button"
        className={"mic-btn" + (recording ? " recording" : "")}
        onClick={toggleRecording}
        title={recording ? "Завершить запись" : "Записать голосовое"}
      >
        <FiMic size={18} />
      </button>
      {recording && (
        <button
          type="button"
          className="mic-btn"
          title="Отменить запись"
          onClick={cancelRecording}
        >
          <FiX size={16} />
        </button>
      )}
    </div>
  );
}
