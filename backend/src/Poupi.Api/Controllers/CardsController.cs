using Poupi.Api.Security;
using Poupi.Application.Dtos;
using Poupi.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Poupi.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/cards")]
public class CardsController(ICardService service, IBillPaymentService payments) : ControllerBase
{
    [HttpGet]
    public async Task<List<CardDto>> List(CancellationToken ct) =>
        await service.ListAsync(User.HouseholdId(), ct);

    [HttpPost]
    public async Task<CardDto> Create(CardInput input, CancellationToken ct) =>
        await service.CreateAsync(User.HouseholdId(), input, ct);

    [HttpPut("{id:guid}")]
    public async Task<CardDto> Update(Guid id, CardInput input, CancellationToken ct) =>
        await service.UpdateAsync(User.HouseholdId(), id, input, ct);

    [HttpPatch("{id:guid}/active")]
    public async Task<CardDto> SetActive(Guid id, SetActiveInput input, CancellationToken ct) =>
        await service.SetActiveAsync(User.HouseholdId(), id, input.Active, ct);

    [HttpGet("payments")]
    public async Task<List<BillPaymentDto>> ListPayments(
        [FromQuery] int year, [FromQuery] int month, CancellationToken ct) =>
        await payments.ListByMonthAsync(User.HouseholdId(), year, month, ct);

    [HttpPut("{id:guid}/payments/{year:int}/{month:int}")]
    public async Task<BillPaymentDto> SetPayment(
        Guid id, int year, int month, BillPaymentInput input, CancellationToken ct) =>
        await payments.SetAsync(User.HouseholdId(), id, year, month, input, ct);

    [HttpDelete("{id:guid}/payments/{year:int}/{month:int}")]
    public async Task<IActionResult> RemovePayment(Guid id, int year, int month, CancellationToken ct)
    {
        await payments.RemoveAsync(User.HouseholdId(), id, year, month, ct);
        return NoContent();
    }
}
