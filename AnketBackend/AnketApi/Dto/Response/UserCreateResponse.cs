using System.Text.Json.Serialization;

namespace AnketApi.Dto.Response
{
    public record UserCreateResponse (
        [property: JsonPropertyName("id")] int Id,
        [property: JsonPropertyName("email")] string Email,
        [property: JsonPropertyName("access_token")] string Access,
        [property: JsonPropertyName("refresh_token")] string Refresh
        )
    {
    }
}
