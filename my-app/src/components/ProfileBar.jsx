import React from "react";

export default function ProfileBar({ user, onOpenProfile }) {
  return (
    <div className="profile-bar">
      <button className="avatar-button" onClick={onOpenProfile}>
        <img className="avatar" src={user.avatarUrl} alt={user.displayName} />
      </button>
      <div className="profile-info">
        <div className="profile-name">{user.displayName}</div>
        <div className="profile-username">@{user.username}</div>
      </div>
    </div>
  );
}
