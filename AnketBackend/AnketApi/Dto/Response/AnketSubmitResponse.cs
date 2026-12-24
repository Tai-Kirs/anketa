namespace AnketApi.Dto.Response
{
    public record AnketSubmitResponse(
        int TotalScore,
        int MaxScore,
        string Message
    );
}
