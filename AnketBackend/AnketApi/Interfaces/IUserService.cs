using AnketApi.Dto.Requests;
using AnketApi.Dto.Response;

namespace AnketApi.Interfaces
{
    public interface IUserService
    {
        Task<UserCreateResponse> CreateUserAsync(UserCreateRequest request);
        Task<EmployerResponse> CreateEmployerAsync(EmployerCreateRequest request);
        Task<UserAccountResponse> GetAccountByIdAsync(int id);
        Task<UserUpdateResponse> UpdateUserAsync(int id, UserUpdateRequest request);
        Task<bool> DeleteEmployerAsync(int id);
    }
}
