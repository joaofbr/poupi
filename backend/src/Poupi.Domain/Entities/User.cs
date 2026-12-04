using Poupi.Domain.Enums;

namespace Poupi.Domain.Entities;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid HouseholdId { get; set; }
    public Household? Household { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public UserRole Role { get; set; } = UserRole.Member;
    public bool Active { get; set; } = true;
    public string Color { get; set; } = "#059669";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? WelcomeSeenAt { get; set; }
    public DateTime? ChecklistDismissedAt { get; set; }
    public DateTime? FamilyGuideStartedAt { get; set; }
    public DateTime? FamilyGuideDismissedAt { get; set; }
    public bool NotifyBills { get; set; } = true;
    public bool NotifyMonthRecap { get; set; } = true;
    public bool NotifyReminder { get; set; } = true;

    public bool Wants(NotificationKind kind) => kind switch
    {
        NotificationKind.BillAlert => NotifyBills,
        NotificationKind.MonthRecap => NotifyMonthRecap,
        _ => NotifyReminder,
    };

    public void SetNotification(NotificationKind kind, bool enabled)
    {
        switch (kind)
        {
            case NotificationKind.BillAlert:
                NotifyBills = enabled;
                break;
            case NotificationKind.MonthRecap:
                NotifyMonthRecap = enabled;
                break;
            default:
                NotifyReminder = enabled;
                break;
        }
    }
}
