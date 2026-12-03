namespace Poupi.Application.Dtos;

public record PlatformOverviewDto(
    int ActiveAccounts,
    int PendingAccounts,
    int SuspendedAccounts,
    int FamilyAccounts,
    int Users,
    int SignupsLast30Days);

public record PlatformMetricsDto(
    int ActiveLast7Days,
    int ActiveLast30Days,
    List<WeeklyActivityDto> Weeks,
    List<CohortDto> Cohorts);

public record WeeklyActivityDto(DateOnly WeekStart, int Entries, int ActiveAccounts);

public record CohortDto(string Month, int Approved, int ActiveNextMonth, bool NextMonthInProgress);

public record AccountActionResultDto(bool EmailSent);

public record AccountDto(
    string Id,
    string Status,
    string Plan,
    DateTime CreatedAt,
    string OwnerName,
    string OwnerEmail,
    int MemberCount);
