namespace Poupi.Application.Dtos;

public record NotificationPreferencesDto(bool Bills, bool MonthRecap, bool Reminder);

public record NotificationPreferenceInput(bool Enabled);

public record NotificationTokenInput(string Token);

public record UnsubscribeDto(string Kind, string Email, bool Enabled);

public record DailyEmailsResultDto(
    int Sent,
    int Bills,
    int MonthRecaps,
    int Reminders,
    int Failed,
    int Deferred);
