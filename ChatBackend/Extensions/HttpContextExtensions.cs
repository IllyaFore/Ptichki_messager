using ChatBackend.Models;

namespace ChatBackend.Extensions;

public static class HttpContextExtensions
{
    public static User GetCurrentUser(this HttpContext ctx)
    {
        return (User)ctx.Items["User"]!;
    }

    public static string GetToken(this HttpContext ctx)
    {
        return (string)ctx.Items["Token"]!;
    }
}
