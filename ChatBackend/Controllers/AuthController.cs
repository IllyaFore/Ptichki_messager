using System;
using System.Threading.Tasks;
using ChatBackend.Data;
using ChatBackend.DTOs;
using ChatBackend.Models;
using ChatBackend.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ChatBackend.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _db;
        private readonly AvatarService _avatar;

        public AuthController(AppDbContext db, AvatarService avatar)
        {
            _db = db;
            _avatar = avatar;
        }

        // POST /api/auth/register
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Username) ||
                string.IsNullOrWhiteSpace(request.Password))
            {
                return BadRequest(new { error = "username и password обязательны" });
            }

            var exists = await _db.Users.AnyAsync(u => u.Username == request.Username);
            if (exists)
            {
                return BadRequest(new { error = "Такой логин уже есть" });
            }

            var nameForAvatar = string.IsNullOrWhiteSpace(request.DisplayName)
                ? request.Username
                : request.DisplayName;

            var autoAvatar = _avatar.CreateLetterAvatar(nameForAvatar);

            var user = new User
            {
                Id = Guid.NewGuid(),
                Username = request.Username,
                // Хешируем пароль
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                DisplayName = nameForAvatar,
                AvatarUrl = string.IsNullOrWhiteSpace(request.AvatarUrl)
                    ? autoAvatar
                    : request.AvatarUrl,
                Birthday = null,
                CreatedAt = DateTime.UtcNow
            };

            _db.Users.Add(user);

            var session = new Session
            {
                Id = Guid.NewGuid(),
                Token = Guid.NewGuid().ToString(),
                UserId = user.Id,
                CreatedAt = DateTime.UtcNow
            };

            _db.Sessions.Add(session);
            await _db.SaveChangesAsync();

            return Ok(new
            {
                token = session.Token,
                user = new
                {
                    user.Id,
                    user.Username,
                    user.DisplayName,
                    user.AvatarUrl,
                    user.Birthday,
                    user.CreatedAt
                }
            });
        }

        // POST /api/auth/login
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Username) ||
                string.IsNullOrWhiteSpace(request.Password))
            {
                return BadRequest(new { error = "username и password обязательны" });
            }

            var user = await _db.Users
                .SingleOrDefaultAsync(u => u.Username == request.Username);

            if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            {
                return BadRequest(new { error = "Неверный логин или пароль" });
            }

            var session = new Session
            {
                Id = Guid.NewGuid(),
                Token = Guid.NewGuid().ToString(),
                UserId = user.Id,
                CreatedAt = DateTime.UtcNow
            };

            _db.Sessions.Add(session);
            await _db.SaveChangesAsync();

            return Ok(new
            {
                token = session.Token,
                user = new
                {
                    user.Id,
                    user.Username,
                    user.DisplayName,
                    user.AvatarUrl,
                    user.Birthday,
                    user.CreatedAt
                }
            });
        }
    }
}
