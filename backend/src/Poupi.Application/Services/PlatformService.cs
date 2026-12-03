using Poupi.Application.Common;
using Poupi.Application.Dtos;
using Poupi.Application.Interfaces;
using Poupi.Domain.Entities;
using Poupi.Domain.Enums;
using Poupi.Domain.Repositories;
using Microsoft.Extensions.Logging;

namespace Poupi.Application.Services;

public class PlatformService(
    IHouseholdRepository households,
    IUserRepository users,
    IEmailSender email,
    InviteOptions invite,
    ILogger<PlatformService> logger) : IPlatformService
{
    private const int SignupWindowDays = 30;
    private const int MetricWeeks = 8;
    private const int CohortMonths = 3;
    private static readonly TimeSpan BrazilOffset = TimeSpan.FromHours(-3);

    public async Task<PlatformOverviewDto> GetOverviewAsync(CancellationToken ct = default)
    {
        var counts = await households.GetCountsAsync(
            DateTime.UtcNow.AddDays(-SignupWindowDays), ct);
        return new PlatformOverviewDto(
            counts.ActiveAccounts,
            counts.PendingAccounts,
            counts.SuspendedAccounts,
            counts.FamilyAccounts,
            counts.Users,
            counts.SignupsLast30Days);
    }

    public async Task<PlatformMetricsDto> GetMetricsAsync(CancellationToken ct = default)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow + BrazilOffset);
        var currentMonth = new DateOnly(today.Year, today.Month, 1);
        var firstCohort = currentMonth.AddMonths(-CohortMonths);
        var currentWeek = today.AddDays(-(((int)today.DayOfWeek + 6) % 7));
        var firstWeek = currentWeek.AddDays(-7 * (MetricWeeks - 1));
        var activitySince = new[] { firstCohort.AddMonths(1), firstWeek, today.AddDays(-29) }.Min();

        var activity = await households.ListActivityAsync(ToUtc(activitySince), BrazilOffset, ct);
        var approvals = await households.ListApprovalsAsync(ToUtc(firstCohort), ct);

        int ActiveBetween(DateOnly from, DateOnly until) => activity
            .Where(a => a.Day >= from && a.Day < until)
            .Select(a => a.HouseholdId)
            .Distinct()
            .Count();

        var weeks = Enumerable.Range(0, MetricWeeks)
            .Select(i => firstWeek.AddDays(7 * i))
            .Select(start => new WeeklyActivityDto(
                start,
                activity.Where(a => a.Day >= start && a.Day < start.AddDays(7)).Sum(a => a.Entries),
                ActiveBetween(start, start.AddDays(7))))
            .ToList();

        var cohorts = Enumerable.Range(0, CohortMonths)
            .Select(i => firstCohort.AddMonths(i))
            .Select(month =>
            {
                var next = month.AddMonths(1);
                var approved = approvals
                    .Where(a => MonthOf(a.ApprovedAt) == month)
                    .Select(a => a.HouseholdId)
                    .ToHashSet();
                var activeNext = activity
                    .Where(a => a.Day >= next && a.Day < next.AddMonths(1) && approved.Contains(a.HouseholdId))
                    .Select(a => a.HouseholdId)
                    .Distinct()
                    .Count();
                return new CohortDto(
                    $"{month.Year:D4}-{month.Month:D2}",
                    approved.Count,
                    activeNext,
                    next == currentMonth);
            })
            .ToList();

        return new PlatformMetricsDto(
            ActiveBetween(today.AddDays(-6), today.AddDays(1)),
            ActiveBetween(today.AddDays(-29), today.AddDays(1)),
            weeks,
            cohorts);
    }

    private static DateTime ToUtc(DateOnly localDay) =>
        DateTime.SpecifyKind(localDay.ToDateTime(TimeOnly.MinValue) - BrazilOffset, DateTimeKind.Utc);

    private static DateOnly MonthOf(DateTime utc)
    {
        var local = utc + BrazilOffset;
        return new DateOnly(local.Year, local.Month, 1);
    }

    public async Task<List<AccountDto>> ListAccountsAsync(CancellationToken ct = default)
    {
        var summaries = await households.ListSummariesAsync(ct);
        return summaries
            .Select(s => new AccountDto(
                s.Id.ToString(),
                s.Status.ToDto(),
                s.Plan.ToDto(),
                s.CreatedAt,
                s.OwnerName,
                s.OwnerEmail,
                s.MemberCount))
            .ToList();
    }

    public async Task<AccountActionResultDto> ApproveAsync(
        Guid householdId, Guid developerId, CancellationToken ct = default)
    {
        var household = await GetInStatusAsync(householdId, HouseholdStatus.Pending, ct);
        household.Status = HouseholdStatus.Active;
        household.ApprovedAt = DateTime.UtcNow;
        household.ApprovedBy = developerId;
        await households.SaveChangesAsync(ct);

        var loginLink = $"{invite.FrontendBaseUrl.TrimEnd('/')}/login";
        var owners = await OwnersAsync(householdId, ct);
        return await NotifyAllAsync(
            owners.Select(o => AccessEmails.Approved(o.Name, o.Email, loginLink)), ct);
    }

    public async Task<AccountActionResultDto> RejectAsync(
        Guid householdId, CancellationToken ct = default)
    {
        await GetInStatusAsync(householdId, HouseholdStatus.Pending, ct);
        var owners = await OwnersAsync(householdId, ct);

        await households.DeleteWithDataAsync(householdId, ct);

        return await NotifyAllAsync(
            owners.Select(o => AccessEmails.Declined(o.Name, o.Email)), ct);
    }

    public async Task SuspendAsync(
        Guid householdId, Guid developerHouseholdId, CancellationToken ct = default)
    {
        if (householdId == developerHouseholdId)
        {
            throw new ValidationException("Você não pode suspender a própria conta.");
        }
        var household = await GetInStatusAsync(householdId, HouseholdStatus.Active, ct);
        household.Status = HouseholdStatus.Suspended;
        await households.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(
        Guid householdId, Guid developerHouseholdId, CancellationToken ct = default)
    {
        if (householdId == developerHouseholdId)
        {
            throw new ValidationException("Você não pode excluir a própria conta.");
        }
        if (await households.GetByIdAsync(householdId, ct) is null)
        {
            throw new NotFoundException("Conta não encontrada.");
        }
        await households.DeleteWithDataAsync(householdId, ct);
    }

    public async Task ReactivateAsync(Guid householdId, CancellationToken ct = default)
    {
        var household = await GetInStatusAsync(householdId, HouseholdStatus.Suspended, ct);
        household.Status = HouseholdStatus.Active;
        await households.SaveChangesAsync(ct);
    }

    private async Task<Household> GetInStatusAsync(
        Guid householdId, HouseholdStatus expected, CancellationToken ct)
    {
        var household = await households.GetByIdAsync(householdId, ct)
            ?? throw new NotFoundException("Conta não encontrada.");
        if (household.Status != expected)
        {
            throw new ConflictException("Esta conta mudou de situação. Atualize a lista e tente de novo.");
        }
        return household;
    }

    private async Task<List<User>> OwnersAsync(Guid householdId, CancellationToken ct) =>
        (await users.ListAsync(householdId, ct))
            .Where(u => u.Role == UserRole.Admin)
            .ToList();

    private async Task<AccountActionResultDto> NotifyAllAsync(
        IEnumerable<EmailMessage> messages, CancellationToken ct)
    {
        var allSent = true;
        foreach (var message in messages)
        {
            try
            {
                await email.SendAsync(message, ct);
            }
            catch (Exception ex)
            {
                allSent = false;
                logger.LogError(ex, "Falha ao enviar \"{Subject}\" para {Email}.",
                    message.Subject, message.ToEmail);
            }
        }
        return new AccountActionResultDto(allSent);
    }
}
