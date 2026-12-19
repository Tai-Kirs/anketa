using AnketApi.Dto.Requests;
using DbAnket.Entities;

namespace AnketApi.Interfaces
{
    public interface IAnswerService
    {
        public Task CreateAsync(AnswerRequest request, Question question);
        public Task GetAllAsync(Guid questionId);
    }
}
