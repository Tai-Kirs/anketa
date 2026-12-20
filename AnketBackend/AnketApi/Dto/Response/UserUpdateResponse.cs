using System.Text.Json.Serialization;

namespace AnketApi.Dto.Response
{
    public record UserUpdateResponse(
        [property: JsonPropertyName("id")] int Id,
        [property: JsonPropertyName("name")] string Name,
        [property: JsonPropertyName("email")] string Email
        )
    {
    }
}
