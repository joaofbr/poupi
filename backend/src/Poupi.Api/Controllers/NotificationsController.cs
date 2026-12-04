using Poupi.Api.Security;
using Poupi.Application.Dtos;
using Poupi.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Poupi.Api.Controllers;

[ApiController]
[Route("api/notifications")]
public class NotificationsController(INotificationService service) : ControllerBase
{
    [Authorize]
    [HttpGet("preferences")]
    public async Task<NotificationPreferencesDto> GetPreferences(CancellationToken ct) =>
        await service.GetPreferencesAsync(User.HouseholdId(), User.Id(), ct);

    [Authorize]
    [HttpPut("preferences/{kind}")]
    public async Task<NotificationPreferencesDto> SetPreference(
        string kind, NotificationPreferenceInput input, CancellationToken ct) =>
        await service.SetPreferenceAsync(User.HouseholdId(), User.Id(), kind, input.Enabled, ct);

    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [HttpGet("unsubscribe")]
    public async Task<UnsubscribeDto> GetUnsubscribe([FromQuery] string token, CancellationToken ct) =>
        await service.GetByTokenAsync(token, ct);

    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [HttpPost("unsubscribe")]
    public async Task<UnsubscribeDto> Unsubscribe(NotificationTokenInput input, CancellationToken ct) =>
        await service.SetByTokenAsync(input.Token, false, ct);

    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [HttpPost("resubscribe")]
    public async Task<UnsubscribeDto> Resubscribe(NotificationTokenInput input, CancellationToken ct) =>
        await service.SetByTokenAsync(input.Token, true, ct);

    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [HttpPost("one-click")]
    public async Task<IActionResult> OneClick([FromQuery] string token, CancellationToken ct)
    {
        await service.SetByTokenAsync(token, false, ct);
        return Ok();
    }
}
