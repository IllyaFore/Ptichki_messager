    namespace ChatBackend.DTOs;

    public class CreateChatRequest
    {
        public string Name { get; set; } = null!;
        public List<Guid>? ParticipantIds { get; set; }
    }

    public class UpdateChatRequest
    {
        public string? Name { get; set; }
        public bool? IsPinned { get; set; }
        public Guid? PinnedMessageId { get; set; }
    }

    public class OpenDirectRequest
    {
        public Guid UserId { get; set; }
    }
