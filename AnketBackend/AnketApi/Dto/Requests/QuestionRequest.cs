using DbAnket.Entities;
using DbAnket.Enums;

namespace AnketApi.Dto.Requests
{
    public record QuestionRequest(
            String Name,
            Boolean IsRequired,
            Boolean IsScore,
            QuestionType Type,
            List<AnswerRequest> Answers
    )
    {
        public Question ToQuestion(Anket anket) => new Question(Name, IsRequired, IsScore, Type, anket);
    }
}
