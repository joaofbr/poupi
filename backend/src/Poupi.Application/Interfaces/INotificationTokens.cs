using Poupi.Domain.Enums;

namespace Poupi.Application.Interfaces;

public interface INotificationTokens
{
    string Create(Guid userId, NotificationKind kind);
    bool TryRead(string token, out Guid userId, out NotificationKind kind);
}
