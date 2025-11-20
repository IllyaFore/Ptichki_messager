import React from "react";

export default function OtherProfileModal({ user, onClose }) {
  if (!user) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal profile-edit-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>Профіль користувача</h3>
          <button className="icon-plain" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-section">
          <div className="profile-main-row">
            <div className="avatar-button large">
              <img
                className="avatar large"
                src={user.avatarUrl}
                alt={user.displayName}
              />
            </div>
            <div className="profile-main-fields">
              <div className="profile-view-field">
                <span className="field-label">Імʼя</span>
                <span className="profile-view-value">
                  {user.displayName || "—"}
                </span>
              </div>

              <div className="profile-view-field">
                <span className="field-label">Імʼя користувача</span>
                <span className="profile-view-value">@{user.username}</span>
              </div>

              <div className="profile-view-field">
                <span className="field-label">Дата народження</span>
                <span className="profile-view-value">
                  {user.birthday || "Не вказано"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* можно добавить ещё инфу позже */}
      </div>
    </div>
  );
}
