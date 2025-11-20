using System;
using System.Collections.Generic;
using System.Text.Json;
using ChatBackend.Models;
using Microsoft.EntityFrameworkCore;

namespace ChatBackend.Data
{
    public class AppDbContext : DbContext
    {
        public DbSet<User> Users => Set<User>();
        public DbSet<Chat> Chats => Set<Chat>();
        public DbSet<ChatUser> ChatUsers => Set<ChatUser>();
        public DbSet<Message> Messages => Set<Message>();
        public DbSet<MessageReaction> MessageReactions => Set<MessageReaction>();
        public DbSet<Session> Sessions => Set<Session>();

        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        // helper-и для readBy
        public static string SerializeReadBy(IEnumerable<Guid> ids)
        {
            return JsonSerializer.Serialize(ids);
        }

        public static List<Guid> DeserializeReadBy(string? json)
        {
            if (string.IsNullOrWhiteSpace(json)) return new List<Guid>();
            try
            {
                var list = JsonSerializer.Deserialize<List<Guid>>(json);
                return list ?? new List<Guid>();
            }
            catch
            {
                return new List<Guid>();
            }
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // ---------- User ----------
            modelBuilder.Entity<User>(b =>
            {
                b.HasKey(u => u.Id);
                b.HasIndex(u => u.Username).IsUnique();

                b.Property(u => u.Username)
                    .IsRequired();

                // ТУТ головне: PasswordHash замість Password
                b.Property(u => u.PasswordHash)
                    .IsRequired();

                b.Property(u => u.DisplayName)
                    .IsRequired();

                b.Property(u => u.AvatarUrl)
                    .IsRequired();

                // Birthday як DateTime? – нічого додаткового не треба
            });

            // ---------- Chat ----------
            modelBuilder.Entity<Chat>(b =>
            {
                b.HasKey(c => c.Id);
                b.Property(c => c.Type).IsRequired();
                b.Property(c => c.Name).IsRequired();
                b.Property(c => c.ParticipantIdsJson).HasDefaultValue("[]");
            });

            // ---------- ChatUser ----------
            modelBuilder.Entity<ChatUser>(b =>
            {
                b.HasKey(cu => new { cu.ChatId, cu.UserId });

                b.HasOne(cu => cu.Chat)
                    .WithMany(c => c.ChatUsers)
                    .HasForeignKey(cu => cu.ChatId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasOne(cu => cu.User)
                    .WithMany(u => u.ChatUsers)
                    .HasForeignKey(cu => cu.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // ---------- Message ----------
            modelBuilder.Entity<Message>(b =>
            {
                b.HasKey(m => m.Id);

                b.Property(m => m.Type).IsRequired();
                b.Property(m => m.Content).IsRequired();
                b.Property(m => m.ReadByJson).HasDefaultValue("[]");

                b.HasOne(m => m.Chat)
                    .WithMany(c => c.Messages)
                    .HasForeignKey(m => m.ChatId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasOne(m => m.User)
                    .WithMany(u => u.Messages)
                    .HasForeignKey(m => m.UserId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasOne(m => m.ReplyTo)
                    .WithMany()
                    .HasForeignKey(m => m.ReplyToId)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // ---------- MessageReaction ----------
            modelBuilder.Entity<MessageReaction>(b =>
            {
                b.HasKey(r => r.Id);

                b.Property(r => r.Emoji).IsRequired();

                b.HasOne(r => r.Message)
                    .WithMany(m => m.Reactions)
                    .HasForeignKey(r => r.MessageId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasOne(r => r.User)
                    .WithMany(u => u.MessageReactions)
                    .HasForeignKey(r => r.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // ---------- Session ----------
            modelBuilder.Entity<Session>(b =>
            {
                b.HasKey(s => s.Id);

                b.Property(s => s.Token).IsRequired();

                b.HasOne(s => s.User)
                    .WithMany(u => u.Sessions)
                    .HasForeignKey(s => s.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
            });
        }
    }
}
