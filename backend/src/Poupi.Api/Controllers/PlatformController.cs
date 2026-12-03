using Poupi.Api.Security;
using Poupi.Application.Common;
using Poupi.Application.Dtos;
using Poupi.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Poupi.Api.Controllers;

[ApiController]
[Authorize(Roles = AppClaims.DeveloperRole)]
[Route("api/platform")]
public class PlatformController(IPlatformService service) : ControllerBase
{
    [HttpGet("overview")]
    public async Task<PlatformOverviewDto> Overview(CancellationToken ct) =>
        await service.GetOverviewAsync(ct);

    [HttpGet("metrics")]
    public async Task<PlatformMetricsDto> Metrics(CancellationToken ct) =>
        await service.GetMetricsAsync(ct);

    [HttpGet("accounts")]
    public async Task<List<AccountDto>> Accounts(CancellationToken ct) =>
        await service.ListAccountsAsync(ct);

    [HttpPost("accounts/{id:guid}/approve")]
    public async Task<AccountActionResultDto> Approve(Guid id, CancellationToken ct) =>
        await service.ApproveAsync(id, User.Id(), ct);

    [HttpPost("accounts/{id:guid}/reject")]
    public async Task<AccountActionResultDto> Reject(Guid id, CancellationToken ct) =>
        await service.RejectAsync(id, ct);

    [HttpPost("accounts/{id:guid}/suspend")]
    public async Task<IActionResult> Suspend(Guid id, CancellationToken ct)
    {
        await service.SuspendAsync(id, User.HouseholdId(), ct);
        return NoContent();
    }

    [HttpPost("accounts/{id:guid}/delete")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await service.DeleteAsync(id, User.HouseholdId(), ct);
        return NoContent();
    }

    [HttpPost("accounts/{id:guid}/reactivate")]
    public async Task<IActionResult> Reactivate(Guid id, CancellationToken ct)
    {
        await service.ReactivateAsync(id, ct);
        return NoContent();
    }
}
