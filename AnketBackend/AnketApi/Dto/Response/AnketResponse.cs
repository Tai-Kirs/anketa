using DbAnket.Entities;
using DbAnket.Enums;

namespace AnketApi.Dto.Response
{
    public record AnketResponse(
        Int32 Id,
        String Name,
        Status Status,
        int CountOfAnswers,
        DateOnly DateLastUpdate
    ) {
        public static AnketResponse ToResponse(Anket anket)
        {
            return new AnketResponse(
                    anket.Id,
                    anket.Name,
                    anket.Status,
                    anket.FilledAnkets.Count,
                    anket.DateOfLastUpdate
                );
        }
    }
}
