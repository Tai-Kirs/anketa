using AnketApi.Dto.Requests;
using AnketApi.Dto.Responses;

namespace AnketApi.Interfaces;

public interface IAuthService
{
    Task<AuthResponse?> LoginAsync(LoginRequest request);
    Task<AuthResponse?> RefreshAsync(string refreshToken);
    Task<bool> LogoutAsync(string refreshToken);
}