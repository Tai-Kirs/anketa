using AnketApi.Dto.Requests;
using AnketApi.Interfaces;
using DbAnket;
using DbAnket.Entities;

namespace AnketApi.Services
{
    public class QuestionService : IQuestionService
    {
        private readonly AnketDbContext dbContext;
        private readonly IAnswerService answerService;

        public QuestionService(AnketDbContext dbContext, IAnswerService answerService)
        {
            this.dbContext = dbContext;
            this.answerService = answerService;
        }

        public async Task CreateAsync(QuestionRequest request, Anket anket)
        {
            var question = request.ToQuestion(anket);

            await dbContext.Questions.AddAsync(question);
            await dbContext.SaveChangesAsync();

            foreach (var answer in request.Answers)
            {
                await answerService.CreateAsync(answer, question);
            }
        }

        public Task GetAll(int anketId)
        {
            throw new NotImplementedException();
        }
    }
}
