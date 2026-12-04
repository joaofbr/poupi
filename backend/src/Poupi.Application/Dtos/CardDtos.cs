namespace Poupi.Application.Dtos;

public record CardDto(
    string Id,
    string Name,
    int ClosingDay,
    int DueDay,
    string? OwnerId,
    string Color,
    bool Active);

public record CardInput(string Name, int ClosingDay, int DueDay, string? OwnerId, string? Color = null);

public record BillPaymentDto(string CardId, DateOnly ReferenceMonth, DateOnly PaidOn, decimal Amount);

public record BillPaymentInput(DateOnly PaidOn, decimal Amount);
