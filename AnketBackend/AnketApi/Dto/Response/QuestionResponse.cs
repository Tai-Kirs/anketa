using DbAnket.Entities;

namespace AnketApi.Dto.Response
{
    public record QuestionOptionResponse(
        Guid Id,
        String Name,
        int Score
    );

    public record QuestionResponse(
        Guid Id,
        String Name,
        int Type,
        bool IsRequired,
        bool IsScore,
        List<QuestionOptionResponse> Answers
    )
    {
        public static QuestionResponse ToResponse(Question question)
        {
            return new QuestionResponse(
                question.Id,
                question.Name,
                (int)question.Type,
                question.IsRequired,
                question.IsScore,
                question.Answers.Select(answer => new QuestionOptionResponse(
                    answer.Id,
                    answer.Name,
                    answer.Score
                )).ToList()
            );
        }
    }
}
