using DbAnket.Entities;

namespace AnketApi.Dto.Response
{
    public record FilledAnketResponse(
        Guid Id,
        DateOnly createdAt,
        List<FilledQuestionResponse> FilledQuestions
    )
    {
        public static FilledAnketResponse ToResponse(FilledAnket filledAnket)
        {
            return new FilledAnketResponse(
                filledAnket.Id,
                filledAnket.createdAt,
                filledAnket.FilledQuestions.Select(fq => FilledQuestionResponse.ToResponse(fq)).ToList()
            );
        }
    }
}
