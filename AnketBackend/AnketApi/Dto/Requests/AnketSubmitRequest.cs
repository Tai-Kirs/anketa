namespace AnketApi.Dto.Requests
{
    public record AnketSubmitRequest(
        Dictionary<Guid, List<Guid>> Answers
    );
}
