using AnketApi.Services;
using DbAnket.Entities;
using DbAnket.Enums;
using Microsoft.Extensions.Options;
using NUnit.Framework;
using System.IdentityModel.Tokens.Jwt;

namespace Tests;

[TestFixture]
public class JwtServiceTests
{
    private JwtService _jwtService;
    private JwtSettings _settings;

    [SetUp]
    public void SetUp()
    {
        _settings = new JwtSettings
        {
            SecretKey = "ОченьДлинныйСекретныйКлючМинимум32СимволаДляHmacSha256!",
            Issuer = "TestIssuer",
            Audience = "TestAudience",
            AccessTokenLifetimeMinutes = 15,
            RefreshTokenLifetimeDays = 7
        };

        var options = Options.Create(_settings);
        _jwtService = new JwtService(options);
    }

    [Test]
    public void GenerateAccessToken_ReturnsValidToken()
    {
        var user = new User("Иван", "ivan@test.com", "hash", Role.ADMIN);

        var token = _jwtService.GenerateAccessToken(user);

        Assert.That(token, Is.Not.Null.And.Not.Empty);

        var handler = new JwtSecurityTokenHandler();
        var jwtToken = handler.ReadJwtToken(token);

        Assert.That(jwtToken.Issuer, Is.EqualTo("TestIssuer"));
        Assert.That(jwtToken.Audiences.First(), Is.EqualTo("TestAudience"));
        Assert.That(jwtToken.Claims.Any(c => c.Type == "userId" && c.Value == user.Id.ToString()));
        Assert.That(jwtToken.Claims.Any(c => c.Type == "email" && c.Value == "ivan@test.com"));
        Assert.That(jwtToken.Claims.Any(c => c.Type == "role" && c.Value == "ADMIN"));
    }

    [Test]
    public void GenerateRefreshToken_ReturnsNonEmptyString()
    {
        var token = _jwtService.GenerateRefreshToken();

        Assert.That(token, Is.Not.Null.And.Not.Empty);
        Assert.That(token.Length, Is.GreaterThan(50));
    }

    [Test]
    public void GenerateRefreshToken_ReturnsUniqueTokens()
    {
        var token1 = _jwtService.GenerateRefreshToken();
        var token2 = _jwtService.GenerateRefreshToken();

        Assert.That(token1, Is.Not.EqualTo(token2));
    }

    [Test]
    public void ValidateAccessToken_ValidToken_ReturnsClaimsPrincipal()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        var token = _jwtService.GenerateAccessToken(user);

        var principal = _jwtService.ValidateAccessToken(token);

        Assert.That(principal, Is.Not.Null);
        Assert.That(principal!.Identity!.IsAuthenticated, Is.True);
    }

    [Test]
    public void ValidateAccessToken_InvalidToken_ReturnsNull()
    {
        var principal = _jwtService.ValidateAccessToken("invalid_token");

        Assert.That(principal, Is.Null);
    }

    [Test]
    public void ValidateAccessToken_TamperedToken_ReturnsNull()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        var token = _jwtService.GenerateAccessToken(user);

        var tampered = token + "tampered";
        var principal = _jwtService.ValidateAccessToken(tampered);

        Assert.That(principal, Is.Null);
    }

    [Test]
    public void GetAccessTokenExpiration_ReturnsFutureDate()
    {
        var expiration = _jwtService.GetAccessTokenExpiration();

        Assert.That(expiration, Is.GreaterThan(DateTime.UtcNow));
        Assert.That(expiration, Is.LessThan(DateTime.UtcNow.AddMinutes(16)));
    }

    [Test]
    public void GetRefreshTokenExpiration_ReturnsFutureDate()
    {
        var expiration = _jwtService.GetRefreshTokenExpiration();

        Assert.That(expiration, Is.GreaterThan(DateTime.UtcNow));
        Assert.That(expiration, Is.LessThan(DateTime.UtcNow.AddDays(8)));
    }
}