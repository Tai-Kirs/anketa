using System.Text.Json.Serialization;

namespace AnketApi.Dto.Requests;

public record LoginRequest (
    [property: JsonPropertyName("email")] String Email,
    [property: JsonPropertyName("password")] String Password
    )
{
}