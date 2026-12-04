using Poupi.Application.Interfaces;
using Poupi.Domain.Entities;

namespace Poupi.Application.Common;

public enum BillMoment
{
    Closing,
    Due,
}

public record BillNotice(Card Card, BillMoment Moment, DateOnly ReferenceMonth, DateOnly Date, int DaysAway);

public record NotificationLinks(string App, string Unsubscribe, string Manage, string OneClick);

public static class NotificationEmails
{
    private static readonly string[] WeekDays =
        ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

    private static readonly string[] Months =
    [
        "janeiro", "fevereiro", "março", "abril", "maio", "junho",
        "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
    ];

    private static readonly string[] CountWords = ["", "Uma", "Duas", "Três"];

    private const string NoValues = "Os e-mails do Poupi nunca mostram valores.";

    public static EmailMessage Bills(User user, IReadOnlyList<BillNotice> notices, NotificationLinks links)
    {
        var bills = notices
            .GroupBy(n => (n.Card.Id, n.ReferenceMonth))
            .Select(g => g.OrderBy(n => n.Moment).ToList())
            .ToList();
        var cardsWithTwoBills = bills
            .GroupBy(b => b[0].Card.Id)
            .Where(g => g.Count() > 1)
            .Select(g => g.Key)
            .ToHashSet();
        var single = bills.Count == 1;
        var first = bills[0][0];

        var items = bills
            .Select(bill => new EmailItem(
                bill[0].Card.Color,
                cardsWithTwoBills.Contains(bill[0].Card.Id)
                    ? $"{bill[0].Card.Name} · fatura de {MonthName(bill[0].ReferenceMonth)}"
                    : bill[0].Card.Name,
                string.Join(" ", bill.Select(Sentence))))
            .ToList();

        var subject = single
            ? $"A fatura do {first.Card.Name} {ShortWhen(first, withDate: true)}"
            : $"{bills.Count} faturas pedem atenção";
        var preheader = string.Join(" ", bills.Select(b => $"{b[0].Card.Name} {ShortWhen(b[0], withDate: false)}."));
        var link = single
            ? $"{links.App}/cards?cartao={first.Card.Id}"
            : $"{links.App}/cards";

        return EmailTemplate.Build(user.Name, user.Email, new EmailContent(
            subject,
            [single
                ? "Uma fatura pede atenção nos próximos dias:"
                : $"{CountWord(bills.Count)} faturas pedem atenção nos próximos dias:"])
        {
            Preheader = preheader,
            Items = items,
            Closing = single
                ? "O total e as compras dela estão no Poupi."
                : "Os totais e as compras de cada uma estão no Poupi.",
            Action = new EmailAction(single ? "Ver a fatura" : "Ver as faturas", link),
            Subscription = Subscription(
                $"Você recebe este e-mail porque o aviso de fatura está ligado. {NoValues}", links),
        });
    }

    public static EmailMessage MonthRecap(User user, DateOnly month, NotificationLinks links)
    {
        var name = MonthName(month);
        return EmailTemplate.Build(user.Name, user.Email, new EmailContent(
            $"Seu resumo de {name} está pronto",
            [$"{Capitalize(name)} fechou. O resumo mostra quanto entrou, quanto saiu, quanto sobrou e para onde "
                + "foi a maior parte do dinheiro."])
        {
            Preheader = "Veja como foi o mês no Poupi.",
            Action = new EmailAction($"Ver o resumo de {name}", $"{links.App}/"),
            Detail = "O resumo fica no Início até o dia 7.",
            Subscription = Subscription(
                $"Você recebe este e-mail porque o resumo do mês está ligado. {NoValues}", links),
        });
    }

    public static EmailMessage Reminder(User user, NotificationLinks links) =>
        EmailTemplate.Build(user.Name, user.Email, new EmailContent(
            "Seus gastos da semana já estão no Poupi?",
            [
                "Faz alguns dias que você não lança nada no Poupi. Que tal pôr em dia agora?",
                "Escreva do seu jeito, como “mercado 120 ontem”, e o Poupi lança com valor, categoria e data.",
            ])
        {
            Preheader = "Escreva como você falaria e o Poupi lança.",
            Action = new EmailAction("Lançar agora", $"{links.App}/?lancar"),
            Subscription = Subscription(
                "Você recebe este e-mail porque o lembrete de lançar está ligado. "
                    + "Ele chega no máximo uma vez por semana.",
                links),
        });

    private static EmailSubscription Subscription(string reason, NotificationLinks links) =>
        new(reason, links.Unsubscribe, links.Manage, links.OneClick);

    private static string Sentence(BillNotice notice) => notice.Moment == BillMoment.Closing
        ? notice.DaysAway <= 0
            ? $"Fecha hoje ({DayMonth(notice.Date)}). Compras de hoje já entram na próxima."
            : $"Fecha amanhã, {WeekDay(notice.Date)} ({DayMonth(notice.Date)}). Compras feitas hoje ainda entram nela."
        : notice.DaysAway switch
        {
            <= 0 => $"Vence hoje ({DayMonth(notice.Date)}).",
            1 => $"Vence amanhã, {WeekDay(notice.Date)} ({DayMonth(notice.Date)}).",
            _ => $"Vence {WeekDay(notice.Date)} ({DayMonth(notice.Date)}).",
        };

    private static string ShortWhen(BillNotice notice, bool withDate)
    {
        var verb = notice.Moment == BillMoment.Closing ? "fecha" : "vence";
        return notice.DaysAway switch
        {
            <= 0 => $"{verb} hoje",
            1 => $"{verb} amanhã",
            _ => withDate
                ? $"{verb} {WeekDay(notice.Date)} ({DayMonth(notice.Date)})"
                : $"{verb} {WeekDay(notice.Date)}",
        };
    }

    private static string CountWord(int count) =>
        count < CountWords.Length ? CountWords[count] : count.ToString();

    private static string WeekDay(DateOnly date) => WeekDays[(int)date.DayOfWeek];

    private static string DayMonth(DateOnly date) => $"{date.Day}/{date.Month}";

    private static string MonthName(DateOnly date) => Months[date.Month - 1];

    private static string Capitalize(string value) => char.ToUpperInvariant(value[0]) + value[1..];
}
