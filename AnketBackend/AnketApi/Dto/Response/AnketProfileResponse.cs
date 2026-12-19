using DbAnket.Entities;

namespace AnketApi.Dto.Response
{
    public record AnketProfileResponse(
        Int32 Id,
        String Name,
        List<FilledAnketResponse> answers
    )
    {
        public static AnketProfileResponse ToResponse(Anket anket)
        {
            return new AnketProfileResponse(
                anket.Id,
                anket.Name,
                anket.FilledAnkets.Select(fa => FilledAnketResponse.ToResponse(fa)).ToList()
            );
        }
    }

}
