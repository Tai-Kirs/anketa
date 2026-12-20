using System.Text.Json.Serialization;

namespace AnketApi.Dto.Requests
{
    public record EmployerCreateRequest(
        [property: JsonPropertyName("head_id")] int HeadId,
        [property: JsonPropertyName("name")] String Name,
        [property: JsonPropertyName("email")] String Email
        )
    {
    }
}
