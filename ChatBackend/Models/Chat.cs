using System;
using System.Collections.Generic;

namespace ChatBackend.Models
{
    public class Chat
    {
        public Guid Id { get; set; }

        // "direct" | "custom" | "group" і т.д.
        public string Type { get; set; } = "direct";

        public string Name { get; set; } = null!;

        public bool IsPinned { get; set; }

        public Guid? PinnedMessageId { get; set; }

        public Guid? OwnerId { get; set; }

        // !!! ВАЖЛИВО: це очікує ChatsController
        // тут зберігається JSON типу ["userId1","userId2",...]
        public string ParticipantIdsJson { get; set; } = "[]";

        // навігації (якщо захочеш потім нормально Many-to-Many)
        public ICollection<ChatUser> ChatUsers { get; set; } = new List<ChatUser>();
        public ICollection<Message> Messages { get; set; } = new List<Message>();
    }
}
