using Poupi.Application.Dtos;

namespace Poupi.Application.Interfaces;

public interface INotificationService
{
    Task<NotificationPreferencesDto> GetPreferencesAsync(
        Guid householdId, Guid userId, CancellationToken ct = default);
    Task<NotificationPreferencesDto> SetPreferenceAsync(
        Guid householdId, Guid userId, string kind, bool enabled, CancellationToken ct = default);
    Task<UnsubscribeDto> GetByTokenAsync(string token, CancellationToken ct = default);
    Task<UnsubscribeDto> SetByTokenAsync(string token, bool enabled, CancellationToken ct = default);
}
