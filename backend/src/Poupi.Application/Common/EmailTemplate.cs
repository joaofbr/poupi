using System.Text.RegularExpressions;
using Poupi.Application.Interfaces;

namespace Poupi.Application.Common;

public record EmailAction(string Label, string Link);

public record EmailItem(string Color, string Title, string Text);

public record EmailSubscription(
    string Reason, string UnsubscribeLink, string ManageLink, string OneClickLink);

public record EmailContent(string Subject, IReadOnlyList<string> Paragraphs)
{
    public string? Preheader { get; init; }
    public IReadOnlyList<EmailItem> Items { get; init; } = [];
    public string? Closing { get; init; }
    public EmailAction? Action { get; init; }
    public string? Detail { get; init; }
    public string? Footer { get; init; }
    public EmailSubscription? Subscription { get; init; }
}

public static partial class EmailTemplate
{
    private const string ButtonColor = "#047857";
    private const string MutedColor = "#64748b";
    private const string BorderColor = "#e2e8f0";
    private const string FallbackDotColor = "#94a3b8";

    public static EmailMessage Build(
        string name,
        string toEmail,
        string subject,
        string message,
        EmailAction? action = null,
        string? detail = null,
        string? footer = null) =>
        Build(name, toEmail, new EmailContent(subject, [message])
        {
            Action = action,
            Detail = detail,
            Footer = footer,
        });

    public static EmailMessage Build(string name, string toEmail, EmailContent content)
    {
        var firstName = name.Split(' ')[0];
        return new EmailMessage(
            toEmail,
            name,
            content.Subject,
            Html(firstName, content),
            Text(firstName, content),
            content.Subscription?.OneClickLink);
    }

    private static string Text(string firstName, EmailContent content)
    {
        var blocks = new List<string> { $"Olá, {firstName}!" };
        blocks.AddRange(content.Paragraphs);
        if (content.Items.Count > 0)
        {
            blocks.Add(string.Join("\n", content.Items.Select(i => $"- {i.Title}: {i.Text}")));
        }
        if (content.Closing is not null)
        {
            blocks.Add(content.Closing);
        }
        if (content.Action is not null)
        {
            blocks.Add(content.Action.Link);
        }
        var notes = string.Join("\n", new[] { content.Detail, content.Footer }.Where(n => n is not null));
        if (notes.Length > 0)
        {
            blocks.Add(notes);
        }
        if (content.Subscription is { } subscription)
        {
            blocks.Add(string.Join("\n",
                subscription.Reason,
                $"Não quero mais receber este aviso: {subscription.UnsubscribeLink}",
                $"Gerenciar avisos: {subscription.ManageLink}"));
        }
        return string.Join("\n\n", blocks) + "\n";
    }

    private static string Html(string firstName, EmailContent content)
    {
        var preheader = content.Preheader is null
            ? string.Empty
            : $"""<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">{Escape(content.Preheader)}</div>""";

        var paragraphs = string.Concat(content.Paragraphs.Select(Paragraph));
        var closing = content.Closing is null ? string.Empty : Paragraph(content.Closing);

        var button = content.Action is null
            ? string.Empty
            : $"""
              <tr><td align="center" style="padding:8px 0 24px">
                <a href="{Escape(content.Action.Link)}"
                   style="display:inline-block;background:{ButtonColor};color:#ffffff;text-decoration:none;
                          font-weight:bold;font-size:15px;padding:14px 28px;border-radius:12px">
                  {Escape(content.Action.Label)}
                </a>
              </td></tr>
              """;

        var fallback = content.Action is null
            ? string.Empty
            : $"Se o botão não funcionar, copie e cole este endereço no navegador:<br>"
              + $"<span style=\"word-break:break-all\">{Escape(content.Action.Link)}</span>";
        var detailRow = string.Concat(
            new[] { content.Detail is null ? null : Escape(content.Detail), fallback }
                .Where(part => !string.IsNullOrEmpty(part))
                .Select(part =>
                    $"""<tr><td style="font-size:13px;line-height:1.6;color:{MutedColor};padding-bottom:12px">{part}</td></tr>"""));
        var footerRow = content.Footer is null
            ? string.Empty
            : $"""<tr><td style="font-size:12px;color:#94a3b8;padding-top:20px">{Escape(content.Footer)}</td></tr>""";

        return
            $"""
            <!doctype html>
            <html lang="pt-BR">
              <body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#1e293b">
                {preheader}
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr><td align="center">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                           style="max-width:520px;background:#ffffff;border-radius:16px;padding:32px">
                      <tr><td style="font-size:20px;font-weight:bold;padding-bottom:8px">Poupi</td></tr>
                      <tr><td style="font-size:16px;padding-bottom:16px">Olá, {Escape(firstName)}!</td></tr>
                      {paragraphs}
                      {Items(content.Items)}
                      {closing}
                      {button}
                      {detailRow}
                      {footerRow}
                      {SubscriptionRow(content.Subscription)}
                    </table>
                  </td></tr>
                </table>
              </body>
            </html>
            """;
    }

    private static string Paragraph(string text) =>
        $"""<tr><td style="font-size:15px;line-height:1.6;padding-bottom:16px">{Escape(text)}</td></tr>""";

    private static string Items(IReadOnlyList<EmailItem> items)
    {
        if (items.Count == 0)
        {
            return string.Empty;
        }
        var rows = items.Select((item, index) =>
        {
            var divider = index < items.Count - 1 ? $"border-bottom:1px solid {BorderColor};" : string.Empty;
            return $"""
                <tr><td style="padding:12px 14px;{divider}">
                  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                    <td valign="top" style="padding:6px 12px 0 0">
                      <span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:{SafeColor(item.Color)}"></span>
                    </td>
                    <td style="font-size:14px;line-height:1.5"><strong>{Escape(item.Title)}</strong><br>{Escape(item.Text)}</td>
                  </tr></table>
                </td></tr>
                """;
        });
        return $"""
            <tr><td style="padding-bottom:16px">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                     style="border:1px solid {BorderColor};border-radius:12px;border-collapse:separate">
                {string.Concat(rows)}
              </table>
            </td></tr>
            """;
    }

    private static string SubscriptionRow(EmailSubscription? subscription)
    {
        if (subscription is null)
        {
            return string.Empty;
        }
        var link = $"color:{ButtonColor}";
        return $"""
            <tr><td style="padding-top:20px">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
                <td style="border-top:1px solid {BorderColor};padding-top:16px;font-size:12px;line-height:1.6;color:{MutedColor}">
                  {Escape(subscription.Reason)}<br><br>
                  <a href="{Escape(subscription.UnsubscribeLink)}" style="{link}">Não quero mais receber este aviso</a>
                  &nbsp;·&nbsp;
                  <a href="{Escape(subscription.ManageLink)}" style="{link}">Gerenciar avisos</a>
                </td>
              </tr></table>
            </td></tr>
            """;
    }

    private static string SafeColor(string color) =>
        HexColor().IsMatch(color) ? color : FallbackDotColor;

    [GeneratedRegex("^#[0-9a-fA-F]{6}$")]
    private static partial Regex HexColor();

    private static string Escape(string value) => value
        .Replace("&", "&amp;")
        .Replace("<", "&lt;")
        .Replace(">", "&gt;")
        .Replace("\"", "&quot;");
}
