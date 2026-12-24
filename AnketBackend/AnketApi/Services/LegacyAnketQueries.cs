using AnketApi.Dto.Response;
using DbAnket;
using Microsoft.EntityFrameworkCore;

namespace AnketApi.Services
{

    public class LegacyAnketQueries
    {
        private readonly AnketDbContext _context;

        public LegacyAnketQueries(AnketDbContext context)
        {
            _context = context;
        }


        public async Task<List<AnketResponse>> GetAllWithoutNoTrackingAsync()
        {
            var ankets = await _context.Ankets
                .Include(a => a.FilledAnkets)
                .ToListAsync();

            return ankets.Select(AnketResponse.ToResponse).ToList();
        }


        public async Task<List<AnketResponse>> GetAllWithNPlusOneAsync()
        {
            var ankets = await _context.Ankets.ToListAsync();
            var result = new List<AnketResponse>(ankets.Count);

            foreach (var anket in ankets)
            {
                var count = await _context.FilledAnkets.CountAsync(f => f.Anket.Id == anket.Id);
                result.Add(new AnketResponse(
                    anket.Id,
                    anket.Name,
                    anket.Status.ToString(),
                    count,
                    anket.DateOfLastUpdate
                ));
            }

            return result;
        }

        public async Task<AnketProfileResponse?> GetByIdWithoutNoTrackingAsync(int id)
        {
            var anket = await _context.Ankets
                .Include(a => a.Questions)
                .ThenInclude(q => q.Answers)
                .Include(a => a.FilledAnkets)
                .ThenInclude(f => f.FilledQuestions)
                .ThenInclude(q => q.FilledAnswers)
                .ThenInclude(a => a.Answer)
                .Include(a => a.FilledAnkets)
                .ThenInclude(f => f.FilledQuestions)
                .ThenInclude(q => q.Question)
                .FirstOrDefaultAsync(a => a.Id == id);

            return anket == null ? null : AnketProfileResponse.ToResponse(anket);
        }
    }
}
