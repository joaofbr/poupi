using Poupi.Domain.Entities;
using Poupi.Domain.Repositories;
using Poupi.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Poupi.Infrastructure.Repositories;

public class BillPaymentRepository(AppDbContext db) : IBillPaymentRepository
{
    public Task<List<CardBillPayment>> ListByMonthAsync(
        Guid householdId, DateOnly referenceMonth, CancellationToken ct = default) =>
        db.CardBillPayments
            .Where(p => p.HouseholdId == householdId && p.ReferenceMonth == referenceMonth)
            .ToListAsync(ct);

    public Task<CardBillPayment?> GetAsync(
        Guid householdId, Guid cardId, DateOnly referenceMonth, CancellationToken ct = default) =>
        db.CardBillPayments.FirstOrDefaultAsync(
            p => p.HouseholdId == householdId && p.CardId == cardId && p.ReferenceMonth == referenceMonth,
            ct);

    public async Task AddAsync(CardBillPayment payment, CancellationToken ct = default) =>
        await db.CardBillPayments.AddAsync(payment, ct);

    public void Remove(CardBillPayment payment) => db.CardBillPayments.Remove(payment);

    public Task SaveChangesAsync(CancellationToken ct = default) =>
        db.SaveChangesAsync(ct);
}
