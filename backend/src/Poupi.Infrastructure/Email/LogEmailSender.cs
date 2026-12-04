using Poupi.Application.Interfaces;
using Microsoft.Extensions.Logging;

namespace Poupi.Infrastructure.Email;

public class LogEmailSender(ILogger<LogEmailSender> logger) : IEmailSender
{
    public Task SendAsync(EmailMessage message, CancellationToken ct = default)
    {
        logger.LogWarning(
            """
            ================ E-MAIL NÃO ENVIADO (SMTP não configurado) ================
            Para....: {Name} <{Email}>
            Assunto.: {Subject}
            Descadastro em um toque: {Unsubscribe}
            --------------------------------------------------------------------------
            {Body}
            ==========================================================================
            """,
            message.ToName, message.ToEmail, message.Subject, message.UnsubscribeUrl ?? "-", message.TextBody);
        return Task.CompletedTask;
    }
}
