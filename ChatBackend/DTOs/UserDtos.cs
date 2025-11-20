namespace ChatBackend.DTOs;

public class UpdateMeRequest
{
    public string? DisplayName { get; set; }
    public string? AvatarUrl { get; set; }
    public string? Username { get; set; }
    public string? Birthday { get; set; }
}

public class ChangePasswordRequest
{
    public string OldPassword { get; set; } = null!;
    public string NewPassword { get; set; } = null!;
}
