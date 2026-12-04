using Poupi.Application.Dtos;

namespace Poupi.Application.Interfaces;

public interface IBillPaymentService
{
    Task<List<BillPaymentDto>> ListByMonthAsync(
        Guid householdId, int year, int month, CancellationToken ct = default);
    Task<BillPaymentDto> SetAsync(
        Guid householdId, Guid cardId, int year, int month, BillPaymentInput input,
        CancellationToken ct = default);
    Task RemoveAsync(Guid householdId, Guid cardId, int year, int month, CancellationToken ct = default);
}
