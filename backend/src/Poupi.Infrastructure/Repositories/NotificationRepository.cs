using Poupi.Domain.Entities;
using Poupi.Domain.Enums;
using Poupi.Domain.ReadModels;
using Poupi.Domain.Repositories;
using Poupi.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Poupi.Infrastructure.Repositories;

public class NotificationRepository(AppDbContext db) : INotificationRepository
{
    public Task<List<User>> ListRecipientsAsync(CancellationToken ct = default) =>
        db.Users
            .Include(u => u.Household)
            .Where(u => u.Active
                && u.PasswordHash != ""
                && u.Household!.Status == HouseholdStatus.Active
                && (u.NotifyBills || u.NotifyMonthRecap || u.NotifyReminder))
            .OrderBy(u => u.CreatedAt)
            .ToListAsync(ct);

    public Task<Dictionary<Guid, int>> CountUsersByHouseholdAsync(
        IReadOnlyCollection<Guid> householdIds, CancellationToken ct = default) =>
        db.Users
            .Where(u => householdIds.Contains(u.HouseholdId))
            .GroupBy(u => u.HouseholdId)
            .Select(g => new { HouseholdId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(g => g.HouseholdId, g => g.Count, ct);

    public Task<List<Card>> ListActiveCardsAsync(
        IReadOnlyCollection<Guid> householdIds, CancellationToken ct = default) =>
        db.Cards
            .Where(c => c.Active && householdIds.Contains(c.HouseholdId))
            .OrderBy(c => c.CreatedAt)
            .ToListAsync(ct);

    public async Task<HashSet<BillKey>> ListBillsWithChargesAsync(
        IReadOnlyCollection<Guid> cardIds, IReadOnlyCollection<DateOnly> months, CancellationToken ct = default)
    {
        var rows = await db.Transactions
            .Where(t => t.Type == TransactionType.Expense
                && t.CardId != null
                && cardIds.Contains(t.CardId.Value)
                && months.Contains(t.ReferenceMonth))
            .Select(t => new { CardId = t.CardId!.Value, t.ReferenceMonth })
            .Distinct()
            .ToListAsync(ct);
        return rows.Select(r => new BillKey(r.CardId, r.ReferenceMonth)).ToHashSet();
    }

    public async Task<HashSet<BillKey>> ListPaidBillsAsync(
        IReadOnlyCollection<Guid> cardIds, IReadOnlyCollection<DateOnly> months, CancellationToken ct = default)
    {
        var rows = await db.CardBillPayments
            .Where(p => cardIds.Contains(p.CardId) && months.Contains(p.ReferenceMonth))
            .Select(p => new { p.CardId, p.ReferenceMonth })
            .ToListAsync(ct);
        return rows.Select(r => new BillKey(r.CardId, r.ReferenceMonth)).ToHashSet();
    }

    public async Task<HashSet<Guid>> ListHouseholdsWithEntriesAsync(
        IReadOnlyCollection<Guid> householdIds, DateOnly referenceMonth, CancellationToken ct = default)
    {
        var ids = await db.Transactions
            .Where(t => householdIds.Contains(t.HouseholdId) && t.ReferenceMonth == referenceMonth)
            .Select(t => t.HouseholdId)
            .Distinct()
            .ToListAsync(ct);
        return ids.ToHashSet();
    }

    public Task<Dictionary<Guid, DateTime>> GetLastEntryByUserAsync(
        IReadOnlyCollection<Guid> userIds, CancellationToken ct = default) =>
        db.Transactions
            .Where(t => userIds.Contains(t.UserId))
            .GroupBy(t => t.UserId)
            .Select(g => new { UserId = g.Key, Last = g.Max(t => t.CreatedAt) })
            .ToDictionaryAsync(g => g.UserId, g => g.Last, ct);

    public Task<List<NotificationDispatch>> ListSentSinceAsync(
        IReadOnlyCollection<Guid> userIds, DateOnly since, CancellationToken ct = default) =>
        db.NotificationDispatches
            .Where(d => userIds.Contains(d.UserId) && d.SentOn >= since)
            .ToListAsync(ct);

    public Task<List<NotificationDispatch>> ListRemindersAsync(
        IReadOnlyCollection<Guid> userIds, CancellationToken ct = default) =>
        db.NotificationDispatches
            .Where(d => userIds.Contains(d.UserId) && d.Kind == NotificationKind.Reminder)
            .ToListAsync(ct);

    public Task<int> CountEmailsSentOnAsync(DateOnly day, CancellationToken ct = default) =>
        db.NotificationDispatches
            .Where(d => d.SentOn == day)
            .Select(d => d.UserId)
            .Distinct()
            .CountAsync(ct);

    public Task AddDispatchesAsync(
        IEnumerable<NotificationDispatch> dispatches, CancellationToken ct = default) =>
        db.NotificationDispatches.AddRangeAsync(dispatches, ct);

    public Task SaveChangesAsync(CancellationToken ct = default) =>
        db.SaveChangesAsync(ct);
}
