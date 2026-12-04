using Poupi.Application.Common;
using Poupi.Application.Dtos;
using Poupi.Application.Interfaces;
using Poupi.Domain.Entities;
using Poupi.Domain.Repositories;

namespace Poupi.Application.Services;

public class BillPaymentService(IBillPaymentRepository payments, ICardRepository cards) : IBillPaymentService
{
    public async Task<List<BillPaymentDto>> ListByMonthAsync(
        Guid householdId, int year, int month, CancellationToken ct = default)
    {
        var list = await payments.ListByMonthAsync(householdId, ReferenceOf(year, month), ct);
        return list.Select(ToDto).ToList();
    }

    public async Task<BillPaymentDto> SetAsync(
        Guid householdId, Guid cardId, int year, int month, BillPaymentInput input,
        CancellationToken ct = default)
    {
        var reference = ReferenceOf(year, month);
        if (input.Amount <= 0)
        {
            throw new ValidationException("Informe o valor pago, maior que zero.");
        }
        if (input.PaidOn.Year is < 2000 or > 2100)
        {
            throw new ValidationException("Informe uma data de pagamento válida.");
        }
        if (await cards.GetByIdAsync(householdId, cardId, ct) is null)
        {
            throw new NotFoundException("Cartão não encontrado.");
        }

        var payment = await payments.GetAsync(householdId, cardId, reference, ct);
        if (payment is null)
        {
            payment = new CardBillPayment
            {
                HouseholdId = householdId,
                CardId = cardId,
                ReferenceMonth = reference,
            };
            await payments.AddAsync(payment, ct);
        }
        payment.PaidOn = input.PaidOn;
        payment.Amount = decimal.Round(input.Amount, 2);
        await payments.SaveChangesAsync(ct);
        return ToDto(payment);
    }

    public async Task RemoveAsync(
        Guid householdId, Guid cardId, int year, int month, CancellationToken ct = default)
    {
        var payment = await payments.GetAsync(householdId, cardId, ReferenceOf(year, month), ct)
            ?? throw new NotFoundException("Pagamento não encontrado.");
        payments.Remove(payment);
        await payments.SaveChangesAsync(ct);
    }

    private static DateOnly ReferenceOf(int year, int month)
    {
        if (year is < 2000 or > 2100 || month is < 1 or > 12)
        {
            throw new ValidationException("Mês inválido.");
        }
        return new DateOnly(year, month, 1);
    }

    private static BillPaymentDto ToDto(CardBillPayment payment) => new(
        payment.CardId.ToString(),
        payment.ReferenceMonth,
        payment.PaidOn,
        payment.Amount);
}
