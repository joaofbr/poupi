using Poupi.Application.Common;
using Poupi.Application.Dtos;
using Poupi.Application.Interfaces;
using Poupi.Domain.Entities;
using Poupi.Domain.Enums;
using Poupi.Domain.Repositories;
using Microsoft.Extensions.Logging;

namespace Poupi.Application.Services;

public class MemberService(
    IUserRepository users,
    ITransactionRepository transactions,
    IMemberInviteService invites,
    IHouseholdService households,
    PlatformOptions platform,
    ILogger<MemberService> logger) : IMemberService
{
    private const string EmailInUse = "Este e-mail já está em uso por outra conta.";

    public async Task<List<MemberDto>> ListAsync(Guid householdId, CancellationToken ct = default)
    {
        var list = await users.ListAsync(householdId, ct);
        return list.Select(user => ToDto(user)).ToList();
    }

    public async Task<MemberDto> CreateAsync(
        Guid householdId, MemberInput input, CancellationToken ct = default)
    {
        var email = Validate(input);
        await households.EnsureFamilyPlanAsync(householdId, ct);
        if (await users.GetByEmailAsync(email, ct) is not null)
        {
            throw new ConflictException(EmailInUse);
        }

        var count = await users.CountAsync(householdId, ct);
        var user = new User
        {
            HouseholdId = householdId,
            Name = input.Name.Trim(),
            Email = email,
            PasswordHash = string.Empty,
            Role = EnumMapping.ParseUserRole(input.Role),
            Color = AvatarPalette.ForIndex(count),
        };
        await users.AddAsync(user, ct);
        await users.SaveChangesAsync(ct);

        return ToDto(user, await TrySendInviteAsync(user, ct));
    }

    private async Task<bool> TrySendInviteAsync(User user, CancellationToken ct)
    {
        try
        {
            await invites.SendInviteAsync(user, ct);
            return true;
        }
        catch (Exception ex)
        {
            logger.LogError(ex,
                "Convite para {Email} não pôde ser enviado.",
                user.Email);
            return false;
        }
    }

    private static void EnsureNotReleased(User user)
    {
        if (ReleasedInvite.IsReleased(user.Email))
        {
            throw new ValidationException(
                "Esta pessoa recusou o convite. Para convidar de novo, cadastre-a outra vez.");
        }
    }

    public async Task DeleteAsync(
        Guid householdId, Guid id, Guid requestedBy, CancellationToken ct = default)
    {
        var user = await GetOrThrowAsync(householdId, id, ct);

        if (user.Id == requestedBy)
        {
            throw new ValidationException(
                "Você não pode excluir a própria conta. Peça a outro administrador.");
        }

        await EnsureAnotherAdminAsync(user, householdId, ct);

        var lancamentos = await transactions.CountByUserAsync(user.Id, ct);
        if (lancamentos > 0)
        {
            var count = lancamentos == 1 ? "1 lançamento" : $"{lancamentos} lançamentos";
            throw new ConflictException(
                $"{user.Name} tem {count} e não pode ser excluído sem apagar esse histórico. " +
                "Desative para tirar o acesso e manter os registros.");
        }

        users.Remove(user);
        await users.SaveChangesAsync(ct);
    }

    public async Task ResendInviteAsync(Guid householdId, Guid id, CancellationToken ct = default)
    {
        var user = await GetOrThrowAsync(householdId, id, ct);
        if (!user.Active)
        {
            throw new ValidationException(
                "Reative o integrante antes de reenviar o convite.");
        }
        await invites.SendInviteAsync(user, ct);
    }

    public async Task<MemberDto> UpdateAsync(
        Guid householdId, Guid id, MemberInput input, Guid requestedBy, CancellationToken ct = default)
    {
        var email = Validate(input);
        var user = await GetOrThrowAsync(householdId, id, ct);
        var existing = await users.GetByEmailAsync(email, ct);
        if (existing is not null && existing.Id != id)
        {
            throw new ConflictException(EmailInUse);
        }

        EnsureNotReleased(user);
        var emailChanged = !string.Equals(email, user.Email, StringComparison.Ordinal);
        var pendingInvite = string.IsNullOrEmpty(user.PasswordHash);
        if (emailChanged && !pendingInvite)
        {
            throw new ValidationException(user.Id == requestedBy
                ? "Troque o seu e-mail pelo Perfil."
                : "O e-mail de quem já ativou a conta não pode ser trocado por outra pessoa.");
        }
        if (emailChanged)
        {
            platform.EnsureSameAccess(user.Email, email);
        }

        var role = EnumMapping.ParseUserRole(input.Role);
        if (role != user.Role && user.Id == requestedBy)
        {
            throw new ValidationException(
                "Você não pode alterar o próprio papel. Peça a outro administrador.");
        }
        if (role != UserRole.Admin)
        {
            await EnsureAnotherAdminAsync(user, householdId, ct);
        }

        user.Name = input.Name.Trim();
        user.Email = email;
        user.Role = role;
        if (emailChanged && pendingInvite)
        {
            await invites.InvalidatePendingAsync(user.Id, ct);
        }
        await users.SaveChangesAsync(ct);

        if (!emailChanged || !pendingInvite || !user.Active)
        {
            return ToDto(user);
        }
        return ToDto(user, await TrySendInviteAsync(user, ct));
    }

    public async Task<MemberDto> SetActiveAsync(
        Guid householdId, Guid id, bool active, Guid requestedBy, CancellationToken ct = default)
    {
        var user = await GetOrThrowAsync(householdId, id, ct);
        EnsureNotReleased(user);
        if (user.Id == requestedBy)
        {
            throw new ValidationException("Você não pode alterar o status da própria conta.");
        }
        if (active && !user.Active)
        {
            await households.EnsureFamilyPlanAsync(householdId, ct);
        }
        if (!active)
        {
            await EnsureAnotherAdminAsync(user, householdId, ct);
        }

        user.Active = active;
        await users.SaveChangesAsync(ct);
        return ToDto(user);
    }

    private async Task EnsureAnotherAdminAsync(User user, Guid householdId, CancellationToken ct)
    {
        if (user.Role == UserRole.Admin
            && user.Active
            && !string.IsNullOrEmpty(user.PasswordHash)
            && await users.CountUsableAdminsAsync(householdId, ct) <= 1)
        {
            throw new ValidationException(
                "Este é o único administrador. Promova outro integrante antes.");
        }
    }

    private async Task<User> GetOrThrowAsync(Guid householdId, Guid id, CancellationToken ct) =>
        await users.GetInHouseholdAsync(householdId, id, ct)
        ?? throw new NotFoundException("Integrante não encontrado.");

    private static string Validate(MemberInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Name) || input.Name.Trim().Length < 2)
        {
            throw new ValidationException("Informe o nome.");
        }
        var email = input.Email.Trim().ToLowerInvariant();
        if (!email.Contains('@'))
        {
            throw new ValidationException("E-mail inválido.");
        }
        return email;
    }

    private static MemberDto ToDto(User user, bool? inviteSent = null) => new(
        user.Id.ToString(),
        user.Name,
        user.Email,
        user.Role.ToDto(),
        user.Active,
        user.Color,
        string.IsNullOrEmpty(user.PasswordHash),
        ReleasedInvite.IsReleased(user.Email),
        inviteSent);
}
