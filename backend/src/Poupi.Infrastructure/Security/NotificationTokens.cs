using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;
using Poupi.Application.Interfaces;
using Poupi.Domain.Enums;
using Microsoft.Extensions.Options;

namespace Poupi.Infrastructure.Security;

public class NotificationTokens(IOptions<JwtOptions> options) : INotificationTokens
{
    private const int PayloadLength = 17;
    private const int MacLength = 16;
    private const string Purpose = "poupi-notification-unsubscribe-v1:";

    private readonly byte[] key = SHA256.HashData(Encoding.UTF8.GetBytes(Purpose + options.Value.Key));

    public string Create(Guid userId, NotificationKind kind)
    {
        var payload = new byte[PayloadLength];
        userId.TryWriteBytes(payload);
        payload[^1] = (byte)kind;
        return $"{Base64Url.EncodeToString(payload)}.{Base64Url.EncodeToString(Mac(payload))}";
    }

    public bool TryRead(string token, out Guid userId, out NotificationKind kind)
    {
        userId = Guid.Empty;
        kind = default;

        var parts = token.Split('.');
        if (parts.Length != 2)
        {
            return false;
        }
        var payload = Decode(parts[0]);
        var mac = Decode(parts[1]);
        if (payload is not { Length: PayloadLength }
            || mac is not { Length: MacLength }
            || !CryptographicOperations.FixedTimeEquals(mac, Mac(payload))
            || !Enum.IsDefined((NotificationKind)payload[^1]))
        {
            return false;
        }

        userId = new Guid(payload.AsSpan(0, 16));
        kind = (NotificationKind)payload[^1];
        return true;
    }

    private byte[] Mac(byte[] payload) => HMACSHA256.HashData(key, payload)[..MacLength];

    private static byte[]? Decode(string value)
    {
        try
        {
            return Base64Url.DecodeFromChars(value);
        }
        catch (FormatException)
        {
            return null;
        }
    }
}
