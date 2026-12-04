namespace Poupi.Application.Common;

public class NotificationOptions
{
    public const string SectionName = "Notifications";

    public string JobKey { get; set; } = string.Empty;

    public int DailyLimit { get; set; } = 250;

    public string ApiBaseUrl { get; set; } = "https://localfinance-api.onrender.com";
}
