using System;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using ChatBackend.Data;
using ChatBackend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ChatBackend.Controllers
{
    [ApiController]
    [Route("api")]
    public class UsersController : ControllerBase
    {
        private readonly AppDbContext _db;

        public UsersController(AppDbContext db)
        {
            _db = db;
        }

        private User? CurrentUser => HttpContext.Items["User"] as User;

        // -------- /api/me --------

        [HttpGet("me")]
        public IActionResult GetMe()
        {
            var user = CurrentUser;
            if (user == null) return Unauthorized();

            return Ok(new
            {
                user = new
                {
                    id = user.Id,
                    username = user.Username,
                    displayName = user.DisplayName,
                    avatarUrl = user.AvatarUrl,
                    birthday = user.Birthday?.ToString("yyyy-MM-dd"),
                    createdAt = user.CreatedAt
                }
            });
        }

        public class UpdateProfileRequest
        {
            public string? DisplayName { get; set; }
            public string? AvatarUrl { get; set; }
            public string? Username { get; set; }
            public string? Birthday { get; set; } // "YYYY-MM-DD"
        }

        [HttpPatch("me")]
        public async Task<IActionResult> UpdateMe([FromBody] UpdateProfileRequest body)
        {
            var user = CurrentUser;
            if (user == null) return Unauthorized();

            if (!string.IsNullOrWhiteSpace(body.DisplayName))
                user.DisplayName = body.DisplayName.Trim();

            if (!string.IsNullOrWhiteSpace(body.AvatarUrl))
                user.AvatarUrl = body.AvatarUrl.Trim();

            if (!string.IsNullOrWhiteSpace(body.Username))
            {
                var newUsername = body.Username.Trim();
                if (newUsername != user.Username)
                {
                    var exists = await _db.Users
                        .AnyAsync(u => u.Username == newUsername && u.Id != user.Id);

                    if (exists)
                        return BadRequest(new { error = "Такой логин уже есть" });

                    user.Username = newUsername;
                }
            }

            if (body.Birthday != null)
            {
                if (DateTime.TryParse(body.Birthday, out var dt))
                    user.Birthday = dt;
                else
                    user.Birthday = null;
            }

            await _db.SaveChangesAsync();

            return Ok(new
            {
                user = new
                {
                    id = user.Id,
                    username = user.Username,
                    displayName = user.DisplayName,
                    avatarUrl = user.AvatarUrl,
                    birthday = user.Birthday?.ToString("yyyy-MM-dd"),
                    createdAt = user.CreatedAt
                }
            });
        }

        // -------- /api/me/password --------

        public class ChangePasswordRequest
        {
            public string OldPassword { get; set; } = null!;
            public string NewPassword { get; set; } = null!;
        }

        [HttpPatch("me/password")]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest body)
        {
            var user = CurrentUser;
            if (user == null) return Unauthorized();

            if (string.IsNullOrWhiteSpace(body.OldPassword) ||
                string.IsNullOrWhiteSpace(body.NewPassword))
            {
                return BadRequest(new { error = "oldPassword и newPassword обязательны" });
            }

            if (!VerifyPassword(body.OldPassword, user.PasswordHash))
            {
                return BadRequest(new { error = "Старый пароль неверный" });
            }

            user.PasswordHash = HashPassword(body.NewPassword);
            await _db.SaveChangesAsync();

            return Ok(new { success = true });
        }

        // -------- /api/users --------

        [HttpGet("users")]
        public async Task<IActionResult> GetUsers()
        {
            var users = await _db.Users.ToListAsync();

            var result = users.Select(u => new
            {
                id = u.Id,
                username = u.Username,
                displayName = u.DisplayName,
                avatarUrl = u.AvatarUrl,
                birthday = u.Birthday?.ToString("yyyy-MM-dd"),
                createdAt = u.CreatedAt
            });

            return Ok(new { users = result });
        }

        // ------- хеш пароля (такий же, як в AuthController) -------

        private static string HashPassword(string password)
        {
            using var sha = SHA256.Create();
            var bytes = Encoding.UTF8.GetBytes(password);
            var hash = sha.ComputeHash(bytes);
            return Convert.ToHexString(hash);
        }

        private static bool VerifyPassword(string password, string storedHash)
        {
            var hash = HashPassword(password);
            return string.Equals(hash, storedHash, StringComparison.OrdinalIgnoreCase);
        }
    }
}
