using System;
using System.Text;

namespace ChatBackend.Services
{
    public class AvatarService
    {
        private static readonly string[] AVATAR_COLORS =
        {
            "#22c55e",
            "#3b82f6",
            "#0ea5e9",
            "#6366f1",
            "#a855f7",
            "#ec4899",
            "#f97316",
            "#14b8a6"
        };

        public string CreateLetterAvatar(string? name)
        {
            var safe = (name ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(safe))
                safe = "?";

            var letter = char.ToUpperInvariant(safe[0]);
            var code = (int)letter;

            int idx = (code >= 65 && code <= 90)
                ? (code - 65) % AVATAR_COLORS.Length
                : code % AVATAR_COLORS.Length;

            var bg = AVATAR_COLORS[Math.Abs(idx) % AVATAR_COLORS.Length];

            var svg = $@"
<svg xmlns=""http://www.w3.org/2000/svg"" width=""128"" height=""128"">
  <rect width=""128"" height=""128"" rx=""64"" fill=""{bg}""/>
  <text x=""50%"" y=""50%"" text-anchor=""middle"" dominant-baseline=""central""
        font-size=""64"" fill=""#ffffff""
        font-family=""system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"">
    {letter}
  </text>
</svg>".Trim();

            var bytes = Encoding.UTF8.GetBytes(svg);
            var base64 = Convert.ToBase64String(bytes);
            return $"data:image/svg+xml;base64,{base64}";
        }
    }
}
