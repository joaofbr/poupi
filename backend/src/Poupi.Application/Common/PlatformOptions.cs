namespace Poupi.Application.Common;

public class PlatformOptions
{
    public const string SectionName = "Platform";

    public List<string> DeveloperEmails { get; set; } = [];

    public bool IsDeveloper(string email) =>
        DeveloperEmails.Any(developer =>
            string.Equals(developer.Trim(), email.Trim(), StringComparison.OrdinalIgnoreCase));

    public void EnsureSameAccess(string currentEmail, string newEmail)
    {
        if (IsDeveloper(currentEmail) != IsDeveloper(newEmail))
        {
            throw new ValidationException("Este e-mail não pode ser usado nesta conta.");
        }
    }
}
