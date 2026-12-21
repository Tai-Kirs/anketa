using System.Text.Json.Serialization;

namespace AnketApi.Dto.Response
{
    public record UserAccountResponse(
        [property: JsonPropertyName("id")] int Id,
        [property: JsonPropertyName("name")] String Name,
        [property: JsonPropertyName("email")] String Email,
        [property: JsonPropertyName("employers")] List<EmployerResponse> Employers,
        [property: JsonPropertyName("ankets")] List<AnketResponse> Ankets
        )
    {
    }
}
