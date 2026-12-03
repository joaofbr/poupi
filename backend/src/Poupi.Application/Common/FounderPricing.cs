using Poupi.Domain.Entities;
using Poupi.Domain.Enums;

namespace Poupi.Application.Common;

public static class FounderPricing
{
    public const decimal Individual = 10m;
    public const decimal Family = 15m;

    public static readonly DateTime? BillingStartsAt = null;

    public static bool Applies(Household household) =>
        household.Status == HouseholdStatus.Active
        && household.ApprovedAt is { } approvedAt
        && (BillingStartsAt is not { } start || approvedAt < start);
}
