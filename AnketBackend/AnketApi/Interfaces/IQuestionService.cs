using AnketApi.Dto.Requests;
using DbAnket.Entities;

namespace AnketApi.Interfaces
{
    public interface IQuestionService
    {
        public Task CreateAsync(QuestionRequest request, Anket anket);
        public Task GetAll(Int32 anketId);
    }
}
