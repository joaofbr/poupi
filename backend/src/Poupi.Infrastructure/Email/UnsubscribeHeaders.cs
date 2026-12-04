namespace Poupi.Infrastructure.Email;

internal static class UnsubscribeHeaders
{
    public const string ListUnsubscribe = "List-Unsubscribe";
    public const string ListUnsubscribePost = "List-Unsubscribe-Post";
    public const string OneClick = "List-Unsubscribe=One-Click";

    public static Dictionary<string, string> For(string url) => new()
    {
        [ListUnsubscribe] = $"<{url}>",
        [ListUnsubscribePost] = OneClick,
    };
}
