using AnketApi.Dto.Requests;
using AnketApi.Dto.Response;

namespace AnketApi.Interfaces
{
    public interface IAnketService
    {
        Task<AnketResponse> CreateAsync(AnketRequest request);
        Task<List<AnketResponse>> GetAllAsync();
        Task<AnketProfileResponse> GetByIdAsync(int id);
        Task<List<AnketResponse>> GetAllByUserIdAsync(int userId);
    }
}
