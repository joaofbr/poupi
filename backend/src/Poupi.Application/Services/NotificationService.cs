using Poupi.Application.Common;
using Poupi.Application.Dtos;
using Poupi.Application.Interfaces;
using Poupi.Domain.Entities;
using Poupi.Domain.Enums;
using Poupi.Domain.Repositories;

namespace Poupi.Application.Services;

public class NotificationService(IUserRepository users, INotificationTokens tokens) : INotificationService
{
    private const string InvalidLink =
        "Este link não vale mais. Para mudar os avisos, entre no Poupi e abra o Perfil.";

    public async Task<NotificationPreferencesDto> GetPreferencesAsync(
        Guid householdId, Guid userId, CancellationToken ct = default) =>
        ToDto(await GetUserAsync(householdId, userId, ct));

    public async Task<NotificationPreferencesDto> SetPreferenceAsync(
        Guid householdId, Guid userId, string kind, bool enabled, CancellationToken ct = default)
    {
        var parsed = NotificationKinds.Parse(kind);
        var user = await GetUserAsync(householdId, userId, ct);
        user.SetNotification(parsed, enabled);
        await users.SaveChangesAsync(ct);
        return ToDto(user);
    }

    public async Task<UnsubscribeDto> GetByTokenAsync(string token, CancellationToken ct = default)
    {
        var (user, kind) = await ReadTokenAsync(token, ct);
        return ToDto(user, kind);
    }

    public async Task<UnsubscribeDto> SetByTokenAsync(
        string token, bool enabled, CancellationToken ct = default)
    {
        var (user, kind) = await ReadTokenAsync(token, ct);
        user.SetNotification(kind, enabled);
        await users.SaveChangesAsync(ct);
        return ToDto(user, kind);
    }

    private async Task<User> GetUserAsync(Guid householdId, Guid userId, CancellationToken ct) =>
        await users.GetInHouseholdAsync(householdId, userId, ct)
            ?? throw new NotFoundException("Usuário não encontrado.");

    private async Task<(User User, NotificationKind Kind)> ReadTokenAsync(string token, CancellationToken ct)
    {
        if (!tokens.TryRead(token ?? string.Empty, out var userId, out var kind))
        {
            throw new NotFoundException(InvalidLink);
        }
        var user = await users.GetByIdAsync(userId, ct)
            ?? throw new NotFoundException(InvalidLink);
        return (user, kind);
    }

    private static NotificationPreferencesDto ToDto(User user) =>
        new(user.NotifyBills, user.NotifyMonthRecap, user.NotifyReminder);

    private static UnsubscribeDto ToDto(User user, NotificationKind kind) =>
        new(kind.ToDto(), MaskEmail(user.Email), user.Wants(kind));

    private static string MaskEmail(string email)
    {
        var at = email.IndexOf('@');
        if (at <= 0)
        {
            return "•••";
        }
        var visible = at > 2 ? 2 : 1;
        return $"{email[..visible]}•••{email[at..]}";
    }
}
