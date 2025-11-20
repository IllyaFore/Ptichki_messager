using System;

namespace ChatBackend.Models
{
    public class MessageReaction
    {
        public Guid Id { get; set; }

        public Guid MessageId { get; set; }
        public Message Message { get; set; } = null!;

        public Guid UserId { get; set; }
        public User User { get; set; } = null!;

        public string Emoji { get; set; } = null!;
    }
}
