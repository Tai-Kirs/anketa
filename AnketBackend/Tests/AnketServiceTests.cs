using AnketApi.Dto.Requests;
using AnketApi.Interfaces;
using AnketApi.Services;
using DbAnket;
using DbAnket.Entities;
using DbAnket.Enums;
using Moq;
using NUnit.Framework;
using Microsoft.EntityFrameworkCore;

namespace Tests;

[TestFixture]
public class AnketServiceTests
{
    private AnketDbContext _context;
    private Mock<IQuestionService> _questionServiceMock;
    private AnketService _anketService;
    private string _dbName;

    [SetUp]
    public void SetUp()
    {
        _dbName = Guid.NewGuid().ToString();
        _context = TestDbHelper.CreateInMemoryContext(_dbName);
        _questionServiceMock = new Mock<IQuestionService>();

        _questionServiceMock
            .Setup(s => s.CreateAsync(It.IsAny<QuestionRequest>(), It.IsAny<Anket>()))
            .Returns(Task.CompletedTask);

        _anketService = new AnketService(_context, _questionServiceMock.Object);
    }

    [TearDown]
    public void TearDown()
    {
        _context.Dispose();
    }

    #region CreateAsync

    [Test]
    public async Task CreateAsync_ValidRequest_CreatesAnket()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var request = new AnketRequest(
            user.Id,
            "Тестовая анкета",
            new List<QuestionRequest>
            {
                new QuestionRequest("Вопрос 1", true, false, QuestionType.SINGLE, new List<AnswerRequest>())
            }
        );

        var result = await _anketService.CreateAsync(request);

        Assert.That(result, Is.Not.Null);
        Assert.That(result.Name, Is.EqualTo("Тестовая анкета"));
    }

    [Test]
    public void CreateAsync_UserNotFound_ThrowsException()
    {
        var request = new AnketRequest(
            999,
            "Тестовая анкета",
            new List<QuestionRequest>()
        );

        Assert.ThrowsAsync<InvalidOperationException>(async () =>
            await _anketService.CreateAsync(request));
    }

    [Test]
    public async Task CreateAsync_CallsQuestionServiceForEachQuestion()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var request = new AnketRequest(
            user.Id,
            "Тестовая анкета",
            new List<QuestionRequest>
            {
                new QuestionRequest("Вопрос 1", true, false, QuestionType.SINGLE, new List<AnswerRequest>()),
                new QuestionRequest("Вопрос 2", false, true, QuestionType.MULTI, new List<AnswerRequest>())
            }
        );

        await _anketService.CreateAsync(request);

        _questionServiceMock.Verify(
            s => s.CreateAsync(It.IsAny<QuestionRequest>(), It.IsAny<Anket>()),
            Times.Exactly(2)
        );
    }

    #endregion

    #region GetAllAsync

    [Test]
    public async Task GetAllAsync_ReturnsAllAnkets()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);

        _context.Ankets.Add(new Anket("Анкета 1", user));
        _context.Ankets.Add(new Anket("Анкета 2", user));
        await _context.SaveChangesAsync();

        var result = await _anketService.GetAllAsync();

        Assert.That(result, Has.Count.EqualTo(2));
    }

    [Test]
    public async Task GetAllAsync_EmptyDb_ReturnsEmptyList()
    {
        var result = await _anketService.GetAllAsync();

        Assert.That(result, Is.Empty);
    }

    #endregion

    #region GetAllByUserIdAsync

    [Test]
    public async Task GetAllByUserIdAsync_ReturnsUserAnkets()
    {
        var user1 = new User("Иван", "ivan@test.com", "hash");
        var user2 = new User("Пётр", "petr@test.com", "hash");
        _context.Users.AddRange(user1, user2);
        await _context.SaveChangesAsync();

        var anket1 = new Anket("Анкета Ивана", user1);
        anket1.Users.Add(user1);
        var anket2 = new Anket("Анкета Петра", user2);
        anket2.Users.Add(user2);

        _context.Ankets.AddRange(anket1, anket2);
        await _context.SaveChangesAsync();

        var result = await _anketService.GetAllByUserIdAsync(user1.Id);

        Assert.That(result, Has.Count.EqualTo(1));
        Assert.That(result[0].Name, Is.EqualTo("Анкета Ивана"));
    }

    [Test]
    public async Task GetAllByUserIdAsync_NoAnkets_ReturnsEmptyList()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var result = await _anketService.GetAllByUserIdAsync(user.Id);

        Assert.That(result, Is.Empty);
    }

    #endregion

    #region GetByIdAsync

    [Test]
    public async Task GetByIdAsync_ExistingAnket_ReturnsProfile()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var anket = new Anket("Тестовая анкета", user);
        _context.Ankets.Add(anket);
        await _context.SaveChangesAsync();

        var result = await _anketService.GetByIdAsync(anket.Id);

        Assert.That(result, Is.Not.Null);
        Assert.That(result.Name, Is.EqualTo("Тестовая анкета"));
    }

    [Test]
    public void GetByIdAsync_NonExistingAnket_ThrowsException()
    {
        Assert.ThrowsAsync<InvalidOperationException>(async () =>
            await _anketService.GetByIdAsync(999));
    }

    #endregion
}