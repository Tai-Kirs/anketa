using AnketApi.Dto.Requests;
using AnketApi.Dto.Responses;
using AnketApi.Interfaces;
using AnketApi.Services;
using DbAnket;
using DbAnket.Entities;
using Moq;
using NUnit.Framework;
using Microsoft.EntityFrameworkCore;

namespace Tests;

[TestFixture]
public class UserServiceTests
{
    private AnketDbContext _context;
    private Mock<IAuthService> _authServiceMock;
    private UserService _userService;
    private string _dbName;

    [SetUp]
    public void SetUp()
    {
        _dbName = Guid.NewGuid().ToString();
        _context = TestDbHelper.CreateInMemoryContext(_dbName);
        _authServiceMock = new Mock<IAuthService>();
        _userService = new UserService(_context, _authServiceMock.Object);
    }

    [TearDown]
    public void TearDown()
    {
        _context.Dispose();
    }

    #region CreateEmployerAsync

    [Test]
    public async Task CreateEmployerAsync_ValidRequest_ReturnsEmployerResponse()
    {
        var request = new EmployerCreateRequest(1, "Иван", "ivan@test.com");

        var result = await _userService.CreateEmployerAsync(request);

        Assert.That(result, Is.Not.Null);
        Assert.That(result.Email, Is.EqualTo("ivan@test.com"));
        Assert.That(result.HeadId, Is.EqualTo(1));
    }

    [Test]
    public void CreateEmployerAsync_DuplicateEmail_ThrowsException()
    {
        _context.Users.Add(new User("Иван", "ivan@test.com", "hash"));
        _context.SaveChanges();

        var request = new EmployerCreateRequest(1, "Иван", "ivan@test.com");

        Assert.ThrowsAsync<Exception>(async () =>
            await _userService.CreateEmployerAsync(request));
    }

    #endregion

    #region CreateUserAsync

    [Test]
    public async Task CreateUserAsync_ValidRequest_ReturnsUserCreateResponse()
    {
        var request = new UserCreateRequest("Иван", "ivan@test.com", "Password123!");

        _authServiceMock
            .Setup(s => s.LoginAsync(It.IsAny<LoginRequest>()))
            .ReturnsAsync(new AuthResponse("access_token", "refresh_token"));

        var result = await _userService.CreateUserAsync(request);

        Assert.That(result, Is.Not.Null);
        Assert.That(result.Email, Is.EqualTo("ivan@test.com"));
        Assert.That(result.Access, Is.EqualTo("access_token"));
        Assert.That(result.Refresh, Is.EqualTo("refresh_token"));
    }

    [Test]
    public void CreateUserAsync_DuplicateEmail_ThrowsException()
    {
        _context.Users.Add(new User("Иван", "ivan@test.com", "hash"));
        _context.SaveChanges();

        var request = new UserCreateRequest("Пётр", "ivan@test.com", "Password123!");

        Assert.ThrowsAsync<Exception>(async () =>
            await _userService.CreateUserAsync(request));
    }

    [Test]
    public void CreateUserAsync_LoginFails_ThrowsException()
    {
        var request = new UserCreateRequest("Иван", "ivan@test.com", "Password123!");

        _authServiceMock
            .Setup(s => s.LoginAsync(It.IsAny<LoginRequest>()))
            .ReturnsAsync((AuthResponse?)null);

        Assert.ThrowsAsync<Exception>(async () =>
            await _userService.CreateUserAsync(request));
    }

    #endregion

    #region GetAccountByIdAsync

    [Test]
    public async Task GetAccountByIdAsync_ExistingUser_ReturnsAccount()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var result = await _userService.GetAccountByIdAsync(user.Id);

        Assert.That(result, Is.Not.Null);
        Assert.That(result.Name, Is.EqualTo("Иван"));
        Assert.That(result.Email, Is.EqualTo("ivan@test.com"));
    }

    [Test]
    public void GetAccountByIdAsync_NonExistingUser_ThrowsException()
    {
        Assert.ThrowsAsync<Exception>(async () =>
            await _userService.GetAccountByIdAsync(999));
    }

    #endregion

    #region UpdateUserAsync

    [Test]
    public async Task UpdateUserAsync_ValidRequest_ReturnsUpdatedUser()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var request = new UserUpdateRequest("Пётр", "petr@test.com");
        var result = await _userService.UpdateUserAsync(user.Id, request);

        Assert.That(result.Name, Is.EqualTo("Пётр"));
        Assert.That(result.Email, Is.EqualTo("petr@test.com"));
    }

    [Test]
    public void UpdateUserAsync_NonExistingUser_ThrowsException()
    {
        var request = new UserUpdateRequest("Пётр", "petr@test.com");

        Assert.ThrowsAsync<Exception>(async () =>
            await _userService.UpdateUserAsync(999, request));
    }

    #endregion
}