using System;
using System.Linq;
using System.Threading.Tasks;
using ChatBackend.Data;
using ChatBackend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ChatBackend.Controllers
{
    [ApiController]
    [Route("api")]
    public class MessagesController : ControllerBase
    {
        private readonly AppDbContext _db;

        public MessagesController(AppDbContext db)
        {
            _db = db;
        }

        // ---------- DTO ----------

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

        // =========================================================
        //   GET /api/chats/{chatId}/messages  – список + readBy
        // =========================================================
        [HttpGet("chats/{chatId}/messages")]
        public async Task<IActionResult> GetMessages(string chatId)
        {
            var user = HttpContext.Items["User"] as User;
            if (user == null) return Unauthorized();

            if (!Guid.TryParse(chatId, out var chatGuid))
                return BadRequest(new { error = "Invalid chatId" });

            var chat = await _db.Chats.FirstOrDefaultAsync(c => c.Id == chatGuid);
            if (chat == null)
            {
                // як у старому Node: просто віддаємо пустий список
                return Ok(new { messages = Array.Empty<object>() });
            }

            var messages = await _db.Messages
                .Where(m => m.ChatId == chatGuid)
                .OrderBy(m => m.CreatedAt)
                .Include(m => m.Reactions)
                .ToListAsync();

            var changed = false;
            var userId = user.Id;

            foreach (var m in messages)
            {
                var readBy = AppDbContext.DeserializeReadBy(m.ReadByJson);
                if (!readBy.Contains(userId))
                {
                    readBy.Add(userId);
                    m.ReadByJson = AppDbContext.SerializeReadBy(readBy);
                    changed = true;
                }
            }

            if (changed)
            {
                await _db.SaveChangesAsync();
            }

            var result = messages.Select(m => new
            {
                id = m.Id,
                chatId = m.ChatId,
                userId = m.UserId,
                type = m.Type,
                content = m.Content,
                createdAt = m.CreatedAt,
                updatedAt = m.UpdatedAt,
                replyToId = m.ReplyToId,
                reactions = m.Reactions.Select(r => new
                {
                    id = r.Id,
                    userId = r.UserId,
                    emoji = r.Emoji
                }).ToList(),
                readBy = AppDbContext.DeserializeReadBy(m.ReadByJson)
            });

            return Ok(new { messages = result });
        }

        // =========================================================
        //   POST /api/chats/{chatId}/messages – отправка сообщения
        // =========================================================
        [HttpPost("chats/{chatId}/messages")]
        public async Task<IActionResult> SendMessage(string chatId, [FromBody] SendMessageRequest body)
        {
            var user = HttpContext.Items["User"] as User;
            if (user == null) return Unauthorized();

            if (!Guid.TryParse(chatId, out var chatGuid))
                return BadRequest(new { error = "Invalid chatId" });

            if (string.IsNullOrWhiteSpace(body.Type) || string.IsNullOrWhiteSpace(body.Content))
                return BadRequest(new { error = "type и content обязательны" });

            var chat = await _db.Chats.FirstOrDefaultAsync(c => c.Id == chatGuid);
            if (chat == null) return NotFound(new { error = "Чат не найден" });

            var msg = new Message
            {
                Id = Guid.NewGuid(),
                ChatId = chatGuid,
                UserId = user.Id,
                Type = body.Type,
                Content = body.Content,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = null,
                ReplyToId = body.ReplyToId,
                ReadByJson = AppDbContext.SerializeReadBy(new[] { user.Id })
            };

            _db.Messages.Add(msg);
            await _db.SaveChangesAsync();

            var readBy = AppDbContext.DeserializeReadBy(msg.ReadByJson);

            return Ok(new
            {
                message = new
                {
                    id = msg.Id,
                    chatId = msg.ChatId,
                    userId = msg.UserId,
                    type = msg.Type,
                    content = msg.Content,
                    createdAt = msg.CreatedAt,
                    updatedAt = msg.UpdatedAt,
                    replyToId = msg.ReplyToId,
                    reactions = Array.Empty<object>(),
                    readBy
                }
            });
        }

        // =========================================================
        //   PATCH /api/messages/{id} – РЕДАКТИРОВАНИЕ
        // =========================================================
        [HttpPatch("messages/{id}")]
        public async Task<IActionResult> EditMessage(string id, [FromBody] EditMessageRequest body)
        {
            var user = HttpContext.Items["User"] as User;
            if (user == null) return Unauthorized();

            if (!Guid.TryParse(id, out var msgId))
                return BadRequest(new { error = "Invalid message id" });

            if (string.IsNullOrWhiteSpace(body.Content))
                return BadRequest(new { error = "content is required" });

            var msg = await _db.Messages
                .Include(m => m.Reactions)
                .FirstOrDefaultAsync(m => m.Id == msgId);

            if (msg == null)
                return NotFound(new { error = "Message not found" });

            if (msg.UserId != user.Id)
                return StatusCode(403, new { error = "Можно редактировать только свои" });

            if (msg.Type != "text")
                return BadRequest(new { error = "Редактировать можно только текстовые сообщения" });

            msg.Content = body.Content;
            msg.UpdatedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync();

            var readBy = AppDbContext.DeserializeReadBy(msg.ReadByJson);

            return Ok(new
            {
                message = new
                {
                    id = msg.Id,
                    chatId = msg.ChatId,
                    userId = msg.UserId,
                    type = msg.Type,
                    content = msg.Content,
                    createdAt = msg.CreatedAt,
                    updatedAt = msg.UpdatedAt,
                    replyToId = msg.ReplyToId,
                    reactions = msg.Reactions.Select(r => new
                    {
                        id = r.Id,
                        userId = r.UserId,
                        emoji = r.Emoji
                    }).ToList(),
                    readBy
                }
            });
        }

        // =========================================================
        //   POST /api/messages/{id}/reactions – реакция
        // =========================================================
        [HttpPost("messages/{id}/reactions")]
        public async Task<IActionResult> ToggleReaction(string id, [FromBody] ReactionRequest body)
        {
            var user = HttpContext.Items["User"] as User;
            if (user == null) return Unauthorized();

            if (!Guid.TryParse(id, out var msgId))
                return BadRequest(new { error = "Invalid message id" });

            if (string.IsNullOrWhiteSpace(body.Emoji))
                return BadRequest(new { error = "emoji обязателен" });

            var msg = await _db.Messages
                .Include(m => m.Reactions)
                .FirstOrDefaultAsync(m => m.Id == msgId);

            if (msg == null)
                return NotFound(new { error = "Message not found" });

            var existingForUser = msg.Reactions.Where(r => r.UserId == user.Id).ToList();
            var hasSame = existingForUser.Any(r => r.Emoji == body.Emoji);

            if (hasSame && existingForUser.Count == 1)
            {
                // снять реакцию
                _db.MessageReactions.RemoveRange(existingForUser);
            }
            else
            {
                // одна реакция на юзера
                _db.MessageReactions.RemoveRange(existingForUser);
                var r = new MessageReaction
                {
                    Id = Guid.NewGuid(),
                    MessageId = msg.Id,
                    UserId = user.Id,
                    Emoji = body.Emoji
                };
                _db.MessageReactions.Add(r);
            }

            await _db.SaveChangesAsync();

            var updated = await _db.Messages
                .Include(m => m.Reactions)
                .FirstAsync(m => m.Id == msgId);

            var readBy = AppDbContext.DeserializeReadBy(updated.ReadByJson);

            return Ok(new
            {
                message = new
                {
                    id = updated.Id,
                    chatId = updated.ChatId,
                    userId = updated.UserId,
                    type = updated.Type,
                    content = updated.Content,
                    createdAt = updated.CreatedAt,
                    updatedAt = updated.UpdatedAt,
                    replyToId = updated.ReplyToId,
                    reactions = updated.Reactions.Select(r => new
                    {
                        id = r.Id,
                        userId = r.UserId,
                        emoji = r.Emoji
                    }).ToList(),
                    readBy
                }
            });
        }

        // =========================================================
        //   DELETE /api/messages/{id} – удалить сообщение
        // =========================================================
        [HttpDelete("messages/{id}")]
        public async Task<IActionResult> DeleteMessage(string id)
        {
            var user = HttpContext.Items["User"] as User;
            if (user == null) return Unauthorized();

            if (!Guid.TryParse(id, out var msgId))
                return BadRequest(new { error = "Invalid message id" });

            var msg = await _db.Messages.FirstOrDefaultAsync(m => m.Id == msgId);
            if (msg == null)
                return NotFound(new { error = "Message not found" });

            if (msg.UserId != user.Id)
                return StatusCode(403, new { error = "Можно удалять только свои" });

            _db.Messages.Remove(msg);
            await _db.SaveChangesAsync();

            return Ok(new { success = true });
        }
    }
}
