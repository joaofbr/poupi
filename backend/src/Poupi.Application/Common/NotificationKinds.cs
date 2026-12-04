using Poupi.Domain.Enums;

namespace Poupi.Application.Common;

public static class NotificationKinds
{
    private const string Bills = "bills";
    private const string MonthRecap = "month-recap";
    private const string Reminder = "reminder";

    public static string ToDto(this NotificationKind kind) => kind switch
    {
        NotificationKind.BillAlert => Bills,
        NotificationKind.MonthRecap => MonthRecap,
        _ => Reminder,
    };

    public static NotificationKind Parse(string value) => value switch
    {
        Bills => NotificationKind.BillAlert,
        MonthRecap => NotificationKind.MonthRecap,
        Reminder => NotificationKind.Reminder,
        _ => throw new NotFoundException("Aviso não encontrado."),
    };
}
