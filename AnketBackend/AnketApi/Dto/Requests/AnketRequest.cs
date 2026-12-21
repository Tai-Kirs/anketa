using DbAnket.Entities;

namespace AnketApi.Dto.Requests
{
    public record AnketRequest(
        String Name,
        List<QuestionRequest> Questions
    )
    {
        public Anket ToAnket() => new Anket(Name);
    }
}
