namespace Poupi.Domain.ReadModels;

public record ActivityDay(Guid HouseholdId, DateOnly Day, int Entries);

public record HouseholdApproval(Guid HouseholdId, DateTime ApprovedAt);
