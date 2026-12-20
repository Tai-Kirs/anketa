using DbAnket.Entities;

namespace AnketApi.Dto.Requests
{
    public record AnketRequest(
        int Userid,
        String Name,
        List<QuestionRequest> Questions
    )
    {
        public Anket ToAnket(User user) => new Anket(Name, user);
    }
}
