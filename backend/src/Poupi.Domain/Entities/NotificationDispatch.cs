using Poupi.Domain.Enums;

namespace Poupi.Domain.Entities;

public class NotificationDispatch
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public NotificationKind Kind { get; set; }
    public string Key { get; set; } = string.Empty;
    public DateOnly SentOn { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
