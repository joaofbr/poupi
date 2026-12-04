namespace Poupi.Application.Dtos;

public record TransactionDto(
    string Id,
    string Type,
    decimal Amount,
    DateOnly Date,
    DateOnly ReferenceMonth,
    string CategoryId,
    string MemberId,
    string Description,
    string? CardId,
    DateTime CreatedAt,
    string? SeriesId = null,
    string? SeriesKind = null,
    int? SeriesIndex = null,
    int? SeriesTotal = null,
    int? SplitTotal = null);

public record TransactionInput(
    string Type,
    decimal Amount,
    DateOnly Date,
    string CategoryId,
    List<string> MemberIds,
    string Description,
    int Repeat = 1,
    string RepeatMode = "installment",
    string? CardId = null);

public record AssignCardInput(string CardId, List<string> TransactionIds);
