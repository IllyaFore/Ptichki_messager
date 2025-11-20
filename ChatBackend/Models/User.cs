using System;
using System.Collections.Generic;

namespace ChatBackend.Models
{
    public class User
    {
        public Guid Id { get; set; }

        public string Username { get; set; } = null!;

        // зберігаємо ХЕШ пароля
        public string PasswordHash { get; set; } = null!;

        public string DisplayName { get; set; } = null!;

        public string AvatarUrl { get; set; } = null!;

        public DateTime? Birthday { get; set; }

        public DateTime CreatedAt { get; set; }

        // Навігаційні властивості
        public ICollection<ChatUser> ChatUsers { get; set; } = new List<ChatUser>();
        public ICollection<Message> Messages { get; set; } = new List<Message>();
        public ICollection<Session> Sessions { get; set; } = new List<Session>();
        public ICollection<MessageReaction> MessageReactions { get; set; } = new List<MessageReaction>();
    }
}
