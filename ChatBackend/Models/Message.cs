using System;
using System.Collections.Generic;

namespace ChatBackend.Models
{
    public class Message
    {
        public Guid Id { get; set; }

        public Guid ChatId { get; set; }
        public Chat Chat { get; set; } = null!;

        public Guid UserId { get; set; }
        public User User { get; set; } = null!;

        public string Type { get; set; } = "text";  // text / image / audio / video / file / videoNote
        public string Content { get; set; } = null!;

        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }

        public Guid? ReplyToId { get; set; }
        public Message? ReplyTo { get; set; }

        // JSON-список прочитавших (як в Node)
        public string ReadByJson { get; set; } = "[]";

        public ICollection<MessageReaction> Reactions { get; set; } = new List<MessageReaction>();
    }
}
