using Poupi.Domain.Entities;

namespace Poupi.Domain.Repositories;

public interface IBillPaymentRepository
{
    Task<List<CardBillPayment>> ListByMonthAsync(
        Guid householdId, DateOnly referenceMonth, CancellationToken ct = default);
    Task<CardBillPayment?> GetAsync(
        Guid householdId, Guid cardId, DateOnly referenceMonth, CancellationToken ct = default);
    Task AddAsync(CardBillPayment payment, CancellationToken ct = default);
    void Remove(CardBillPayment payment);
    Task SaveChangesAsync(CancellationToken ct = default);
}
