using AnketApi.Dto.Requests;
using AnketApi.Dto.Response;
using AnketApi.Interfaces;
using DbAnket;
using Microsoft.EntityFrameworkCore;

namespace AnketApi.Services
{
    public class AnketService : IAnketService
    {
        private readonly AnketDbContext dbContext;
        private readonly IQuestionService questionService;

        public AnketService(AnketDbContext dbContext, IQuestionService questionService)
        {
            this.dbContext = dbContext;
            this.questionService = questionService;
        }

        public async Task<AnketResponse> CreateAsync(AnketRequest request)
        {
            using var transaction = await dbContext.Database.BeginTransactionAsync();

            try
            {
                var response = await CreateAnket(request);

                await transaction.CommitAsync();

                return response;
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task<List<AnketResponse>> GetAllAsync()
        {
            var response = await dbContext.Ankets.Include(a => a.FilledAnkets)
                .Select(a => AnketResponse.ToResponse(a)).ToListAsync();

            return response;
        }

        public async Task<AnketProfileResponse> GetByIdAsync(int id)
        {
            var response = await dbContext.Ankets.Include(a => a.FilledAnkets)
                .ThenInclude(fa => fa.FilledQuestions)
                .ThenInclude(fq => fq.FilledAnswers)
                .Where(a => a.Id == id)
                .Select(a => AnketProfileResponse.ToResponse(a))
                .FirstOrDefaultAsync();
            if (response == null)
                throw new InvalidOperationException("Anket not found");


            return response;
        }

        private async Task<AnketResponse> CreateAnket(AnketRequest request)
        {
            var anket = request.ToAnket();

            await dbContext.Ankets.AddAsync(anket);
            await dbContext.SaveChangesAsync();

            foreach(var question in request.Questions)
            {
                await questionService.CreateAsync(question, anket);
            }

            return AnketResponse.ToResponse(anket);
        }
    }
}