using Poupi.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Poupi.Infrastructure.Persistence;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Household> Households => Set<Household>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Transaction> Transactions => Set<Transaction>();
    public DbSet<Card> Cards => Set<Card>();
    public DbSet<CardBillPayment> CardBillPayments => Set<CardBillPayment>();
    public DbSet<PasswordSetupToken> PasswordSetupTokens => Set<PasswordSetupToken>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<NotificationDispatch> NotificationDispatches => Set<NotificationDispatch>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Household>(entity =>
        {
            entity.Property(h => h.Plan).HasConversion<string>().HasMaxLength(12);
            entity.Property(h => h.Status).HasConversion<string>().HasMaxLength(12);
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.Property(u => u.Name).HasMaxLength(120);
            entity.Property(u => u.Email).HasMaxLength(180);
            entity.HasIndex(u => u.Email).IsUnique();
            entity.Property(u => u.PasswordHash).HasMaxLength(300);
            entity.Property(u => u.Role).HasConversion<string>().HasMaxLength(10);
            entity.Property(u => u.Color).HasMaxLength(9);
            entity.HasOne(u => u.Household)
                .WithMany()
                .HasForeignKey(u => u.HouseholdId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Category>(entity =>
        {
            entity.Property(c => c.Name).HasMaxLength(80);
            entity.Property(c => c.Kind).HasConversion<string>().HasMaxLength(10);
            entity.Property(c => c.Color).HasMaxLength(9);
            entity.Property(c => c.Icon).HasMaxLength(40);
            entity.HasOne<Household>()
                .WithMany()
                .HasForeignKey(c => c.HouseholdId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Card>(entity =>
        {
            entity.Property(c => c.Name).HasMaxLength(60);
            entity.Property(c => c.Color).HasMaxLength(9);
            entity.HasIndex(c => c.HouseholdId);
            entity.HasOne<Household>()
                .WithMany()
                .HasForeignKey(c => c.HouseholdId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<User>()
                .WithMany()
                .HasForeignKey(c => c.OwnerId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<CardBillPayment>(entity =>
        {
            entity.Property(p => p.Amount).HasPrecision(18, 2);
            entity.HasIndex(p => new { p.CardId, p.ReferenceMonth }).IsUnique();
            entity.HasIndex(p => new { p.HouseholdId, p.ReferenceMonth });
            entity.HasOne<Household>()
                .WithMany()
                .HasForeignKey(p => p.HouseholdId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<Card>()
                .WithMany()
                .HasForeignKey(p => p.CardId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<NotificationDispatch>(entity =>
        {
            entity.Property(d => d.Kind).HasConversion<string>().HasMaxLength(12);
            entity.Property(d => d.Key).HasMaxLength(120);
            entity.HasIndex(d => new { d.UserId, d.Key }).IsUnique();
            entity.HasIndex(d => d.SentOn);
            entity.HasOne<User>()
                .WithMany()
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PasswordSetupToken>(entity =>
        {
            entity.Property(t => t.TokenHash).HasMaxLength(64);
            entity.HasIndex(t => t.TokenHash).IsUnique();
            entity.HasOne(t => t.User)
                .WithMany()
                .HasForeignKey(t => t.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.Property(t => t.TokenHash).HasMaxLength(64);
            entity.HasIndex(t => t.TokenHash).IsUnique();
            entity.HasOne(t => t.User)
                .WithMany()
                .HasForeignKey(t => t.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Transaction>(entity =>
        {
            entity.Property(t => t.Type).HasConversion<string>().HasMaxLength(10);
            entity.Property(t => t.Amount).HasPrecision(18, 2);
            entity.Property(t => t.Description).HasMaxLength(200);
            entity.HasIndex(t => new { t.HouseholdId, t.ReferenceMonth });
            entity.HasIndex(t => t.SeriesId);
            entity.HasOne<Household>()
                .WithMany()
                .HasForeignKey(t => t.HouseholdId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<Card>()
                .WithMany()
                .HasForeignKey(t => t.CardId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.Property(t => t.SeriesKind).HasConversion<string>().HasMaxLength(12);
            entity.HasOne(t => t.Category)
                .WithMany()
                .HasForeignKey(t => t.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(t => t.User)
                .WithMany()
                .HasForeignKey(t => t.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
