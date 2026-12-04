using Poupi.Domain.Entities;
using Poupi.Domain.ReadModels;

namespace Poupi.Domain.Repositories;

public interface INotificationRepository
{
    Task<List<User>> ListRecipientsAsync(CancellationToken ct = default);
    Task<Dictionary<Guid, int>> CountUsersByHouseholdAsync(
        IReadOnlyCollection<Guid> householdIds, CancellationToken ct = default);
    Task<List<Card>> ListActiveCardsAsync(
        IReadOnlyCollection<Guid> householdIds, CancellationToken ct = default);
    Task<HashSet<BillKey>> ListBillsWithChargesAsync(
        IReadOnlyCollection<Guid> cardIds, IReadOnlyCollection<DateOnly> months, CancellationToken ct = default);
    Task<HashSet<BillKey>> ListPaidBillsAsync(
        IReadOnlyCollection<Guid> cardIds, IReadOnlyCollection<DateOnly> months, CancellationToken ct = default);
    Task<HashSet<Guid>> ListHouseholdsWithEntriesAsync(
        IReadOnlyCollection<Guid> householdIds, DateOnly referenceMonth, CancellationToken ct = default);
    Task<Dictionary<Guid, DateTime>> GetLastEntryByUserAsync(
        IReadOnlyCollection<Guid> userIds, CancellationToken ct = default);
    Task<List<NotificationDispatch>> ListSentSinceAsync(
        IReadOnlyCollection<Guid> userIds, DateOnly since, CancellationToken ct = default);
    Task<List<NotificationDispatch>> ListRemindersAsync(
        IReadOnlyCollection<Guid> userIds, CancellationToken ct = default);
    Task<int> CountEmailsSentOnAsync(DateOnly day, CancellationToken ct = default);
    Task AddDispatchesAsync(IEnumerable<NotificationDispatch> dispatches, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}
