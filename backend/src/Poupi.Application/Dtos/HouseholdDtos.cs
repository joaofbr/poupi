namespace Poupi.Application.Dtos;

public record HouseholdDto(string Plan, FounderOfferDto? Founder);

public record FounderOfferDto(decimal Individual, decimal Family);

public record SetPlanInput(string Plan);
