using DbAnket.Entities;

namespace AnketApi.Dto.Response
{
    public record FilledQuestionResponse(
        Guid Id,
        String Name,
        List<String> Answers
    )
    {
        public static FilledQuestionResponse ToResponse(FilledQuestion filledQuestion)
        {
            return new FilledQuestionResponse(
                filledQuestion.Id,
                filledQuestion.Question.Name,
                filledQuestion.FilledAnswers.Select(fa => fa.Answer.Name).ToList()
            );
        }
    }
}
