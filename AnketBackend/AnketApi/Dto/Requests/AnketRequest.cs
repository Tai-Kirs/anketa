using DbAnket.Entities;
using DbAnket.Enums;

namespace AnketApi.Dto.Requests
{
    public record AnketRequest(
        int Userid,
        String Name,
        List<QuestionRequest> Questions,
        String? Status = null
    )
    {
        public Anket ToAnket(User user)
        {
            var anket = new Anket(Name, user);
            if (string.Equals(Status, "UNPUBLISH", StringComparison.OrdinalIgnoreCase))
                anket.Status = DbAnket.Enums.Status.UNPUBLISH;
            return anket;
        }
    }
}
