using Poupi.Application.Dtos;

namespace Poupi.Application.Interfaces;

public interface IDailyEmailService
{
    Task<DailyEmailsResultDto> RunAsync(string? jobKey, CancellationToken ct = default);
}
