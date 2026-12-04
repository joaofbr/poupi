using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Poupi.Application.Common;
using Poupi.Application.Dtos;
using Poupi.Application.Interfaces;
using Poupi.Domain.Billing;
using Poupi.Domain.Entities;
using Poupi.Domain.Enums;
using Poupi.Domain.ReadModels;
using Poupi.Domain.Repositories;
using Microsoft.Extensions.Logging;

namespace Poupi.Application.Services;

public class DailyEmailService(
    INotificationRepository repository,
    IEmailSender email,
    INotificationTokens tokens,
    NotificationOptions options,
    InviteOptions invite,
    ILogger<DailyEmailService> logger) : IDailyEmailService
{
    private const int ClosingNoticeDays = 1;
    private const int DueNoticeDays = 3;
    private const int RecapLastDay = 7;
    private const int ReminderIdleDays = 5;
    private const int ReminderEveryDays = 7;
    private const int RemindersWithoutEntry = 3;
    private const int HistoryDays = 40;
    private static readonly TimeSpan BrazilOffset = TimeSpan.FromHours(-3);

    private record Planned(User User, NotificationKind Kind, EmailMessage Message, IReadOnlyList<string> Keys);

    private record KeyedNotice(BillNotice Notice, string Key);

    public async Task<DailyEmailsResultDto> RunAsync(string? jobKey, CancellationToken ct = default)
    {
        EnsureKey(jobKey);

        var today = DateOnly.FromDateTime(DateTime.UtcNow + BrazilOffset);
        var recipients = await repository.ListRecipientsAsync(ct);
        if (recipients.Count == 0)
        {
            return new DailyEmailsResultDto(0, 0, 0, 0, 0, 0);
        }

        var userIds = recipients.Select(u => u.Id).ToList();
        var history = await repository.ListSentSinceAsync(userIds, today.AddDays(-HistoryDays), ct);
        var sentToday = history.Where(d => d.SentOn == today).Select(d => d.UserId).ToHashSet();
        var sentKeys = history.Select(d => (d.UserId, d.Key)).ToHashSet();
        var pending = recipients.Where(u => !sentToday.Contains(u.Id)).ToList();

        var bills = await PlanBillsAsync(pending, today, sentKeys, ct);
        var recap = await PlanRecapAsync(pending, today, sentKeys, ct);
        var reminders = await PlanRemindersAsync(pending, today, ct);

        var planned = new List<Planned>();
        foreach (var user in pending)
        {
            if (bills.TryGetValue(user.Id, out var notices))
            {
                planned.Add(new Planned(
                    user,
                    NotificationKind.BillAlert,
                    NotificationEmails.Bills(user, notices.Select(n => n.Notice).ToList(),
                        LinksFor(user, NotificationKind.BillAlert)),
                    notices.Select(n => n.Key).ToList()));
            }
            else if (recap.Users.Contains(user.Id))
            {
                planned.Add(new Planned(
                    user,
                    NotificationKind.MonthRecap,
                    NotificationEmails.MonthRecap(user, recap.Month, LinksFor(user, NotificationKind.MonthRecap)),
                    [recap.Key]));
            }
            else if (reminders.Contains(user.Id))
            {
                planned.Add(new Planned(
                    user,
                    NotificationKind.Reminder,
                    NotificationEmails.Reminder(user, LinksFor(user, NotificationKind.Reminder)),
                    [$"reminder:{today.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}"]));
            }
        }

        return await SendAsync(planned.OrderBy(p => p.Kind).ToList(), today, ct);
    }

    private void EnsureKey(string? jobKey)
    {
        if (string.IsNullOrEmpty(options.JobKey))
        {
            throw new NotFoundException("Rotina não configurada.");
        }
        var expected = Encoding.UTF8.GetBytes(options.JobKey);
        var given = Encoding.UTF8.GetBytes(jobKey ?? string.Empty);
        if (!CryptographicOperations.FixedTimeEquals(expected, given))
        {
            throw new UnauthorizedException("Chave da rotina inválida.");
        }
    }

    private async Task<Dictionary<Guid, List<KeyedNotice>>> PlanBillsAsync(
        List<User> pending, DateOnly today, HashSet<(Guid, string)> sentKeys, CancellationToken ct)
    {
        var wanting = pending.Where(u => u.NotifyBills).ToList();
        var householdIds = wanting.Select(u => u.HouseholdId).Distinct().ToList();
        if (householdIds.Count == 0)
        {
            return new();
        }

        var cards = await repository.ListActiveCardsAsync(householdIds, ct);
        var candidates = cards.SelectMany(card => CandidatesFor(card, today)).ToList();
        if (candidates.Count == 0)
        {
            return new();
        }

        var cardIds = cards.Select(c => c.Id).ToList();
        var months = candidates.Select(c => c.Notice.ReferenceMonth).Distinct().ToList();
        var withCharges = await repository.ListBillsWithChargesAsync(cardIds, months, ct);
        var paid = await repository.ListPaidBillsAsync(cardIds, months, ct);
        var userCounts = await repository.CountUsersByHouseholdAsync(householdIds, ct);

        var notices = candidates
            .Where(c =>
            {
                var bill = new BillKey(c.Notice.Card.Id, c.Notice.ReferenceMonth);
                return withCharges.Contains(bill) && (c.Notice.Moment != BillMoment.Due || !paid.Contains(bill));
            })
            .ToList();

        var plan = new Dictionary<Guid, List<KeyedNotice>>();
        foreach (var user in wanting)
        {
            var hasFamily = user.Household!.Plan == HouseholdPlan.Family
                && userCounts.GetValueOrDefault(user.HouseholdId) > 1;
            var mine = notices
                .Where(n => n.Notice.Card.HouseholdId == user.HouseholdId
                    && (!hasFamily || n.Notice.Card.OwnerId is null || n.Notice.Card.OwnerId == user.Id)
                    && !sentKeys.Contains((user.Id, n.Key)))
                .ToList();
            if (mine.Count > 0)
            {
                plan[user.Id] = mine;
            }
        }
        return plan;
    }

    private static IEnumerable<KeyedNotice> CandidatesFor(Card card, DateOnly today)
    {
        var open = CardBilling.ReferenceMonth(card, today);
        var closesOn = CardBilling.ClosingDate(card, open);
        if (DaysBetween(today, closesOn) == ClosingNoticeDays)
        {
            yield return Keyed(new BillNotice(card, BillMoment.Closing, open, closesOn, ClosingNoticeDays));
        }

        foreach (var reference in new[] { open.AddMonths(-1), open })
        {
            var dueOn = CardBilling.DueDate(card, reference);
            var days = DaysBetween(today, dueOn);
            if (days is >= 0 and <= DueNoticeDays)
            {
                yield return Keyed(new BillNotice(card, BillMoment.Due, reference, dueOn, days));
            }
        }
    }

    private static KeyedNotice Keyed(BillNotice notice)
    {
        var moment = notice.Moment == BillMoment.Closing ? "closing" : "due";
        return new KeyedNotice(notice, $"bill-{moment}:{notice.Card.Id}:{MonthKey(notice.ReferenceMonth)}");
    }

    private async Task<(DateOnly Month, string Key, HashSet<Guid> Users)> PlanRecapAsync(
        List<User> pending, DateOnly today, HashSet<(Guid, string)> sentKeys, CancellationToken ct)
    {
        var month = new DateOnly(today.Year, today.Month, 1).AddMonths(-1);
        var key = $"recap:{MonthKey(month)}";
        if (today.Day > RecapLastDay)
        {
            return (month, key, []);
        }

        var wanting = pending
            .Where(u => u.NotifyMonthRecap && !sentKeys.Contains((u.Id, key)))
            .ToList();
        if (wanting.Count == 0)
        {
            return (month, key, []);
        }

        var withEntries = await repository.ListHouseholdsWithEntriesAsync(
            wanting.Select(u => u.HouseholdId).Distinct().ToList(), month, ct);
        return (month, key, wanting.Where(u => withEntries.Contains(u.HouseholdId)).Select(u => u.Id).ToHashSet());
    }

    private async Task<HashSet<Guid>> PlanRemindersAsync(
        List<User> pending, DateOnly today, CancellationToken ct)
    {
        var wanting = pending.Where(u => u.NotifyReminder).ToList();
        if (wanting.Count == 0)
        {
            return [];
        }

        var ids = wanting.Select(u => u.Id).ToList();
        var lastEntries = await repository.GetLastEntryByUserAsync(ids, ct);
        var reminders = (await repository.ListRemindersAsync(ids, ct)).ToLookup(r => r.UserId);

        var due = new HashSet<Guid>();
        foreach (var user in wanting)
        {
            var since = new[]
            {
                user.CreatedAt,
                user.Household!.ApprovedAt ?? user.CreatedAt,
                lastEntries.GetValueOrDefault(user.Id),
            }.Max();
            if (DaysBetween(LocalDate(since), today) < ReminderIdleDays)
            {
                continue;
            }

            var sinceIdle = reminders[user.Id].Where(r => r.CreatedAt > since).ToList();
            if (sinceIdle.Count >= RemindersWithoutEntry
                || sinceIdle.Any(r => DaysBetween(r.SentOn, today) < ReminderEveryDays))
            {
                continue;
            }
            due.Add(user.Id);
        }
        return due;
    }

    private async Task<DailyEmailsResultDto> SendAsync(
        List<Planned> planned, DateOnly today, CancellationToken ct)
    {
        var remaining = options.DailyLimit - await repository.CountEmailsSentOnAsync(today, ct);
        var sent = new Dictionary<NotificationKind, int>();
        var failed = 0;
        var deferred = 0;

        foreach (var item in planned)
        {
            if (remaining <= 0)
            {
                deferred++;
                continue;
            }
            try
            {
                await email.SendAsync(item.Message, ct);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                failed++;
                logger.LogError(ex, "Falha ao enviar o aviso {Kind} para o usuário {UserId}.",
                    item.Kind, item.User.Id);
                continue;
            }

            remaining--;
            sent[item.Kind] = sent.GetValueOrDefault(item.Kind) + 1;
            await repository.AddDispatchesAsync(
                item.Keys.Select(key => new NotificationDispatch
                {
                    UserId = item.User.Id,
                    Kind = item.Kind,
                    Key = key,
                    SentOn = today,
                }),
                ct);
            await repository.SaveChangesAsync(ct);
        }

        var result = new DailyEmailsResultDto(
            sent.Values.Sum(),
            sent.GetValueOrDefault(NotificationKind.BillAlert),
            sent.GetValueOrDefault(NotificationKind.MonthRecap),
            sent.GetValueOrDefault(NotificationKind.Reminder),
            failed,
            deferred);
        logger.LogInformation(
            "Avisos do dia {Day}: {Sent} enviados ({Bills} fatura, {Recaps} resumo, {Reminders} lembrete), "
                + "{Failed} falharam, {Deferred} ficaram para amanhã.",
            today, result.Sent, result.Bills, result.MonthRecaps, result.Reminders, result.Failed, result.Deferred);
        return result;
    }

    private NotificationLinks LinksFor(User user, NotificationKind kind)
    {
        var token = Uri.EscapeDataString(tokens.Create(user.Id, kind));
        var app = invite.FrontendBaseUrl.TrimEnd('/');
        var api = options.ApiBaseUrl.TrimEnd('/');
        return new NotificationLinks(
            app,
            $"{app}/parar-aviso?token={token}",
            $"{app}/profile",
            $"{api}/api/notifications/one-click?token={token}");
    }

    private static DateOnly LocalDate(DateTime utc) => DateOnly.FromDateTime(utc + BrazilOffset);

    private static int DaysBetween(DateOnly from, DateOnly to) => to.DayNumber - from.DayNumber;

    private static string MonthKey(DateOnly month) =>
        month.ToString("yyyy-MM", CultureInfo.InvariantCulture);
}
