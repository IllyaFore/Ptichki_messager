namespace ChatBackend.DTOs;

public class SendMessageRequest
{
    public string Type { get; set; } = null!;
    public string Content { get; set; } = null!;
    public Guid? ReplyToId { get; set; }
}

public class EditMessageRequest
{
    public string Content { get; set; } = null!;
}

public class ReactionRequest
{
    public string Emoji { get; set; } = null!;
}
