using DbAnket.Entities;

namespace AnketApi.Dto.Requests
{
    public record AnswerRequest(
        String Name,
        Int32 Score
    )
    {
        public Answer ToAnswer(Question question) => new Answer(Name, Score, question);
    }
}
