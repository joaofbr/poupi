using Poupi.Api.Security;
using Poupi.Application.Dtos;
using Poupi.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Poupi.Api.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/jobs")]
public class JobsController(IDailyEmailService dailyEmails) : ControllerBase
{
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [HttpPost("daily-emails")]
    public async Task<DailyEmailsResultDto> DailyEmails(
        [FromHeader(Name = "X-Job-Key")] string? key, CancellationToken ct) =>
        await dailyEmails.RunAsync(key, ct);
}
