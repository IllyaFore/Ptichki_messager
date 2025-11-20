using System.Text.Json;
using ChatBackend.Data;
using ChatBackend.DTOs;
using ChatBackend.Extensions;
using ChatBackend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ChatBackend.Controllers;

[ApiController]
[Route("api/chats")]
public class ChatsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ChatsController(AppDbContext db)
    {
        _db = db;
    }

    private static List<Guid> ParseParticipants(Chat chat)
        => JsonSerializer.Deserialize<List<Guid>>(chat.ParticipantIdsJson ?? "[]") ?? new();

    private static void SetParticipants(Chat chat, List<Guid> ids)
        => chat.ParticipantIdsJson = JsonSerializer.Serialize(ids);

    [HttpGet]
    public async Task<IActionResult> GetChats()
    {
        var user = HttpContext.GetCurrentUser();

        var chats = await _db.Chats
            .Include(c => c.Messages)
            .ToListAsync();

        var result = chats
            .Where(c => ParseParticipants(c).Contains(user.Id))
            .Select(c =>
            {
                var msgs = c.Messages
                    .OrderBy(m => m.CreatedAt)
                    .ToList();

                var last = msgs.LastOrDefault();

                var unread = msgs.Count(m =>
                {
                    var readBy = JsonSerializer.Deserialize<List<Guid>>(m.ReadByJson ?? "[]") ?? new();
                    return !readBy.Contains(user.Id);
                });

                object? lastMessage = null;
                if (last != null)
                {
                    lastMessage = new
                    {
                        last.Id,
                        last.Type,
                        Content = last.Type == "text" ? last.Content : "",
                        last.CreatedAt
                    };
                }

                return new
                {
                    c.Id,
                    c.Type,
                    c.Name,
                    c.IsPinned,
                    c.PinnedMessageId,
                    participantIds = ParseParticipants(c),
                    lastMessage,
                    unreadCount = unread
                };
            })
            .ToList();

        return Ok(new { chats = result });
    }

    [HttpPost("{chatId}/read-all")]
    public async Task<IActionResult> MarkAllRead(string chatId)
    {
        if (!Guid.TryParse(chatId, out var id))
            return BadRequest();

        var user = HttpContext.GetCurrentUser();
        var messages = await _db.Messages
            .Where(m => m.ChatId == id)
            .ToListAsync();

        foreach (var msg in messages)
        {
            var readBy = JsonSerializer.Deserialize<List<Guid>>(msg.ReadByJson ?? "[]") ?? new();
            if (!readBy.Contains(user.Id))
                readBy.Add(user.Id);

            msg.ReadByJson = JsonSerializer.Serialize(readBy);
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true });
    }

    [HttpPost("{chatId}/mark-unread")]
    public async Task<IActionResult> MarkUnread(string chatId)
    {
        if (!Guid.TryParse(chatId, out var id))
            return BadRequest();

        var user = HttpContext.GetCurrentUser();
        var messages = await _db.Messages
            .Where(m => m.ChatId == id)
            .ToListAsync();

        // робимо останнє повідомлення непрочитаним
        var last = messages
            .OrderBy(m => m.CreatedAt)
            .LastOrDefault();

        if (last != null)
        {
            var readBy = JsonSerializer.Deserialize<List<Guid>>(last.ReadByJson ?? "[]") ?? new();
            readBy.Remove(user.Id);
            last.ReadByJson = JsonSerializer.Serialize(readBy);
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true });
    }

    [HttpPost("{chatId}/archive")]
    public async Task<IActionResult> ArchiveChat(string chatId)
    {
        if (!Guid.TryParse(chatId, out var id))
            return BadRequest();

        var user = HttpContext.GetCurrentUser();
        var chat = await _db.Chats.FindAsync(id);
        if (chat == null)
            return NotFound(new { error = "Чат не найден" });

        var participants = ParseParticipants(chat);
        if (!participants.Contains(user.Id))
            return StatusCode(403, new { error = "Нет доступа к чату" });

        // Здесь пока нет логики архивации, просто заглушка
        return Ok(new { success = true });
    }

    [HttpPost("{chatId}/unarchive")]
    public async Task<IActionResult> UnarchiveChat(string chatId)
    {
        if (!Guid.TryParse(chatId, out var id))
            return BadRequest();

        var user = HttpContext.GetCurrentUser();
        var chat = await _db.Chats.FindAsync(id);
        if (chat == null)
            return NotFound(new { error = "Чат не найден" });

        var participants = ParseParticipants(chat);
        if (!participants.Contains(user.Id))
            return StatusCode(403, new { error = "Нет доступа к чату" });

        // Заглушка для разархивации
        return Ok(new { success = true });
    }

    [HttpPost]
    public async Task<IActionResult> CreateChat([FromBody] CreateChatRequest request)
    {
        var user = HttpContext.GetCurrentUser();

        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest(new { error = "Нет имени чата" });

        var chat = new Chat
        {
            Id = Guid.NewGuid(),
            Type = "custom",
            Name = request.Name.Trim(),
            OwnerId = user.Id
        };

        var participants = request.ParticipantIds?.ToList() ?? new List<Guid>();
        if (!participants.Contains(user.Id))
            participants.Add(user.Id);

        SetParticipants(chat, participants);

        _db.Chats.Add(chat);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            chat = new
            {
                chat.Id,
                chat.Type,
                chat.Name,
                chat.IsPinned,
                chat.PinnedMessageId,
                participantIds = participants
            }
        });
    }

    [HttpPost("direct")]
    public async Task<IActionResult> OpenDirect([FromBody] OpenDirectRequest body)
    {
        var user = HttpContext.GetCurrentUser();
        var otherId = body.UserId;

        if (otherId == user.Id)
            return BadRequest(new { error = "Нельзя создать чат с самим собой" });

        var other = await _db.Users.FindAsync(otherId);
        if (other == null)
            return NotFound(new { error = "Пользователь не найден" });

        var chats = await _db.Chats.ToListAsync();
        var existing = chats.FirstOrDefault(c =>
        {
            if (c.Type != "direct") return false;
            var p = ParseParticipants(c);
            return p.Count == 2 && p.Contains(user.Id) && p.Contains(otherId);
        });

        if (existing == null)
        {
            existing = new Chat
            {
                Id = Guid.NewGuid(),
                Type = "direct",
                Name = $"{user.DisplayName} ↔ {other.DisplayName}"
            };
            SetParticipants(existing, new List<Guid> { user.Id, otherId });
            _db.Chats.Add(existing);
            await _db.SaveChangesAsync();
        }

        return Ok(new
        {
            chat = new
            {
                existing.Id,
                existing.Type,
                existing.Name,
                existing.IsPinned,
                existing.PinnedMessageId,
                participantIds = ParseParticipants(existing)
            }
        });
    }

    [HttpPatch("{chatId}")]
    public async Task<IActionResult> UpdateChat(string chatId, [FromBody] UpdateChatRequest body)
    {
        if (!Guid.TryParse(chatId, out var id))
            return BadRequest();

        var user = HttpContext.GetCurrentUser();
        var chat = await _db.Chats.FindAsync(id);
        if (chat == null)
            return NotFound(new { error = "Чат не найден" });

        var participants = ParseParticipants(chat);
        if (!participants.Contains(user.Id))
            return StatusCode(403, new { error = "Нет доступа к чату" });

        if (!string.IsNullOrWhiteSpace(body.Name) && chat.Type != "direct")
            chat.Name = body.Name.Trim();

        if (body.IsPinned.HasValue)
            chat.IsPinned = body.IsPinned.Value;

        // pinnedMessageId можем кидать null щоб відкріпити
        chat.PinnedMessageId = body.PinnedMessageId;

        await _db.SaveChangesAsync();
        return Ok(new { chat });
    }

    [HttpPost("{chatId}/clear")]
    public async Task<IActionResult> ClearChat(string chatId)
    {
        if (!Guid.TryParse(chatId, out var id))
            return BadRequest();

        var user = HttpContext.GetCurrentUser();
        var chat = await _db.Chats.FindAsync(id);
        if (chat == null)
            return NotFound(new { error = "Чат не найден" });

        var participants = ParseParticipants(chat);
        if (!participants.Contains(user.Id))
            return StatusCode(403, new { error = "Нет доступа к чату" });

        var msgs = _db.Messages.Where(m => m.ChatId == id);
        _db.Messages.RemoveRange(msgs);

        await _db.SaveChangesAsync();
        return Ok(new { success = true });
    }

    [HttpDelete("{chatId}")]
    public async Task<IActionResult> DeleteChat(string chatId)
    {
        if (!Guid.TryParse(chatId, out var id))
            return BadRequest();

        var user = HttpContext.GetCurrentUser();
        var chat = await _db.Chats.FindAsync(id);
        if (chat == null)
            return NotFound(new { error = "Чат не найден" });

        var participants = ParseParticipants(chat);
        if (!participants.Contains(user.Id))
            return StatusCode(403, new { error = "Нет доступа к чату" });

        var msgs = _db.Messages.Where(m => m.ChatId == id);
        _db.Messages.RemoveRange(msgs);
        _db.Chats.Remove(chat);

        await _db.SaveChangesAsync();
        return Ok(new { success = true });
    }
}
