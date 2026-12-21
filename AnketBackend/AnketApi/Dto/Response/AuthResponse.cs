using System.Text.Json.Serialization;

namespace AnketApi.Dto.Responses;

public record AuthResponse(
    [property: JsonPropertyName("access_token")] String AccessToken,
    [property: JsonPropertyName("refresh_token")] String RefreshToken
)
{ }