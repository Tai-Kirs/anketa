using System.Text.Json.Serialization;

namespace AnketApi.Dto.Response
{
    public record EmployerResponse(
        [property: JsonPropertyName("id")] int Id,
        [property: JsonPropertyName("head_id")] int? HeadId,
        [property: JsonPropertyName("name")] String Name,
        [property: JsonPropertyName("email")] String Email,
        [property: JsonPropertyName("answer_quantity")] int AnswerQuantity
    )
    {
    }
}
