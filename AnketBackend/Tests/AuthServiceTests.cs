using AnketApi.Dto.Requests;
using AnketApi.Interfaces;
using AnketApi.Services;
using DbAnket;
using DbAnket.Entities;
using Moq;
using NUnit.Framework;
using Microsoft.EntityFrameworkCore;

namespace Tests;

[TestFixture]
public class AuthServiceTests
{
    private AnketDbContext _context;
    private Mock<IJwtService> _jwtServiceMock;
    private AuthService _authService;
    private string _dbName;

    [SetUp]
    public void SetUp()
    {
        _dbName = Guid.NewGuid().ToString();
        _context = TestDbHelper.CreateInMemoryContext(_dbName);
        _jwtServiceMock = new Mock<IJwtService>();

        _jwtServiceMock.Setup(s => s.GenerateAccessToken(It.IsAny<User>()))
            .Returns("access_token");
        _jwtServiceMock.Setup(s => s.GenerateRefreshToken())
            .Returns("refresh_token");
        _jwtServiceMock.Setup(s => s.GetRefreshTokenExpiration())
            .Returns(DateTime.UtcNow.AddDays(7));

        _authService = new AuthService(_context, _jwtServiceMock.Object);
    }

    [TearDown]
    public void TearDown()
    {
        _context.Dispose();
    }

    #region LoginAsync

    [Test]
    public async Task LoginAsync_ValidCredentials_ReturnsAuthResponse()
    {
        var password = "Password123!";
        var hash = BCrypt.Net.BCrypt.HashPassword(password);
        var user = new User("Иван", "ivan@test.com", hash);
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var request = new LoginRequest("ivan@test.com", password);
        var result = await _authService.LoginAsync(request);

        Assert.That(result, Is.Not.Null);
        Assert.That(result!.AccessToken, Is.EqualTo("access_token"));
        Assert.That(result.RefreshToken, Is.EqualTo("refresh_token"));
    }

    [Test]
    public async Task LoginAsync_WrongEmail_ReturnsNull()
    {
        var user = new User("Иван", "ivan@test.com", BCrypt.Net.BCrypt.HashPassword("Password123!"));
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var request = new LoginRequest("wrong@test.com", "Password123!");
        var result = await _authService.LoginAsync(request);

        Assert.That(result, Is.Null);
    }

    [Test]
    public async Task LoginAsync_WrongPassword_ReturnsNull()
    {
        var user = new User("Иван", "ivan@test.com", BCrypt.Net.BCrypt.HashPassword("Password123!"));
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var request = new LoginRequest("ivan@test.com", "WrongPassword!");
        var result = await _authService.LoginAsync(request);

        Assert.That(result, Is.Null);
    }

    [Test]
    public async Task LoginAsync_CaseInsensitiveEmail_ReturnsAuthResponse()
    {
        var user = new User("Иван", "ivan@test.com", BCrypt.Net.BCrypt.HashPassword("Password123!"));
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var request = new LoginRequest("IVAN@TEST.COM", "Password123!");
        var result = await _authService.LoginAsync(request);

        Assert.That(result, Is.Not.Null);
    }

    #endregion

    #region RefreshAsync

    [Test]
    public async Task RefreshAsync_ValidToken_ReturnsNewTokens()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var session = new UserSession
        {
            Token = "valid_refresh",
            UserId = user.Id,
            ExpiresAt = DateTime.UtcNow.AddDays(7)
        };
        _context.Sessions.Add(session);
        await _context.SaveChangesAsync();

        var result = await _authService.RefreshAsync("valid_refresh");

        Assert.That(result, Is.Not.Null);
        Assert.That(result!.AccessToken, Is.EqualTo("access_token"));
        Assert.That(result.RefreshToken, Is.Not.EqualTo("valid_refresh"));
    }

    [Test]
    public async Task RefreshAsync_NonExistingToken_ReturnsNull()
    {
        var result = await _authService.RefreshAsync("nonexistent");

        Assert.That(result, Is.Null);
    }

    [Test]
    public async Task RefreshAsync_ExpiredToken_ReturnsNull()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var session = new UserSession
        {
            Token = "expired_refresh",
            UserId = user.Id,
            ExpiresAt = DateTime.UtcNow.AddDays(-1)
        };
        _context.Sessions.Add(session);
        await _context.SaveChangesAsync();

        var result = await _authService.RefreshAsync("expired_refresh");

        Assert.That(result, Is.Null);
    }

    [Test]
    public async Task RefreshAsync_RevokedToken_ReturnsNull()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var session = new UserSession
        {
            Token = "revoked_refresh",
            UserId = user.Id,
            ExpiresAt = DateTime.UtcNow.AddDays(7),
            IsRevoked = true
        };
        _context.Sessions.Add(session);
        await _context.SaveChangesAsync();

        var result = await _authService.RefreshAsync("revoked_refresh");

        Assert.That(result, Is.Null);
    }

    #endregion

    #region LogoutAsync

    [Test]
    public async Task LogoutAsync_ValidToken_ReturnsTrueAndRevokes()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var session = new UserSession
        {
            Token = "logout_token",
            UserId = user.Id,
            ExpiresAt = DateTime.UtcNow.AddDays(7)
        };
        _context.Sessions.Add(session);
        await _context.SaveChangesAsync();

        var result = await _authService.LogoutAsync("logout_token");

        Assert.That(result, Is.True);

        var updated = await _context.Sessions.FirstAsync(s => s.Token == "logout_token");
        Assert.That(updated.IsRevoked, Is.True);
    }

    [Test]
    public async Task LogoutAsync_NonExistingToken_ReturnsFalse()
    {
        var result = await _authService.LogoutAsync("nonexistent");

        Assert.That(result, Is.False);
    }

    #endregion
}