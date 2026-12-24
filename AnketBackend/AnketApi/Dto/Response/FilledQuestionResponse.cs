using DbAnket.Entities;

namespace AnketApi.Dto.Response
{
    public record FilledQuestionResponse(
        Guid Id,
        String Name,
        List<String> Answers,
        int Type,
        bool IsScore,
        List<int> Scores
    )
    {
        public static FilledQuestionResponse ToResponse(FilledQuestion filledQuestion)
        {
            return new FilledQuestionResponse(
                filledQuestion.Id,
                filledQuestion.Question.Name,
                filledQuestion.FilledAnswers.Select(fa => fa.Answer.Name).ToList(),
                (int)filledQuestion.Question.Type,
                filledQuestion.Question.IsScore,
                filledQuestion.FilledAnswers.Select(fa => fa.Answer.Score).ToList()
            );
        }
    }
}
