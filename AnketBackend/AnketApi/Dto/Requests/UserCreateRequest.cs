using System.Text.Json.Serialization;

namespace AnketApi.Dto.Requests
{
    public record UserCreateRequest(
        [property: JsonPropertyName("name")] String Name,
        [property: JsonPropertyName("email")] String Email,
        [property: JsonPropertyName("password")] String Password
        )
    {
    }
}
