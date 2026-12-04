namespace Poupi.Domain.Entities;

public class CardBillPayment
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid HouseholdId { get; set; }
    public Guid CardId { get; set; }
    public DateOnly ReferenceMonth { get; set; }
    public DateOnly PaidOn { get; set; }
    public decimal Amount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
