using AnketApi.Dto.Requests;
using AnketApi.Interfaces;
using DbAnket;
using DbAnket.Entities;

namespace AnketApi.Services
{
    public class AnswerService : IAnswerService
    {
        private readonly AnketDbContext dbContext;

        public AnswerService(AnketDbContext dbContext)
        {
            this.dbContext = dbContext;
        }

        public async Task CreateAsync(AnswerRequest request, Question question)
        {
            var answer = request.ToAnswer(question);

            await dbContext.Answers.AddAsync(answer);
            await dbContext.SaveChangesAsync();


        }

        public Task GetAllAsync(Guid questionId)
        {
            throw new NotImplementedException();
        }
    }
}
