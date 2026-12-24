using DbAnket.Entities;

namespace AnketApi.Dto.Response
{
    public record AnketProfileResponse(
        Int32 Id,
        String Name,
        String Status,
        List<FilledAnketResponse> answers,
        List<QuestionResponse> questions
    )
    {
        public static AnketProfileResponse ToResponse(Anket anket)
        {
            return new AnketProfileResponse(
                anket.Id,
                anket.Name,
                anket.Status.ToString(),
                anket.FilledAnkets.Select(fa => FilledAnketResponse.ToResponse(fa)).ToList(),
                (anket.Questions ?? new List<Question>())
                    .Select(question => QuestionResponse.ToResponse(question)).ToList()
            );
        }
    }

}
