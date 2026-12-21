using System.Text.Json.Serialization;

namespace AnketApi.Dto.Requests
{
    public record UserUpdateRequest(
        [property: JsonPropertyName("name")] string Name,
        [property: JsonPropertyName("email")] string Email
        )
    {
    }
}
