using AnketApi.Dto.Requests;
using AnketApi.Dto.Responses;
using AnketApi.Interfaces;
using DbAnket;
using DbAnket.Entities;
using Microsoft.EntityFrameworkCore;

namespace AnketApi.Services;

public class AuthService : IAuthService
{
    private readonly AnketDbContext _context;
    private readonly IJwtService _jwtService;

    public AuthService(AnketDbContext context, IJwtService jwtService)
    {
        _context = context;
        _jwtService = jwtService;
    }

    public async Task<AuthResponse?> LoginAsync(LoginRequest request)
    {
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Email.ToLower() == request.Email.ToLower());

        if (user == null)
            return null;

        if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return null;

        var accessToken = _jwtService.GenerateAccessToken(user);
        var refreshTokenString = _jwtService.GenerateRefreshToken();

        var refreshToken = new UserSession
        {
            Token = refreshTokenString,
            UserId = user.Id,
            ExpiresAt = _jwtService.GetRefreshTokenExpiration()
        };
        _context.Sessions.Add(refreshToken);
        await _context.SaveChangesAsync();

        return new AuthResponse(accessToken, refreshTokenString);
    }

    public async Task<AuthResponse?> RefreshAsync(string refreshTokenString)
    {
        var storedToken = await _context.Sessions
            .Include(t => t.User)
            .FirstOrDefaultAsync(t => t.Token == refreshTokenString);

        if (storedToken == null || !storedToken.IsActive)
            return null;

        var user = storedToken.User;

        storedToken.IsRevoked = true;

        var newAccessToken = _jwtService.GenerateAccessToken(user);
        var newRefreshTokenString = _jwtService.GenerateRefreshToken();

        var newRefreshToken = new UserSession
        {
            Token = newRefreshTokenString,
            UserId = user.Id,
            ExpiresAt = _jwtService.GetRefreshTokenExpiration()
        };
        _context.Sessions.Add(newRefreshToken);
        await _context.SaveChangesAsync();

        return new AuthResponse(newAccessToken, newRefreshTokenString);
    }

    public async Task<bool> LogoutAsync(string refreshTokenString)
    {
        var storedToken = await _context.Sessions
            .FirstOrDefaultAsync(t => t.Token == refreshTokenString);

        if (storedToken == null)
            return false;

        storedToken.IsRevoked = true;
        await _context.SaveChangesAsync();
        return true;
    }
}