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

    #region CreateAsync status and optimized list queries

    [Test]
    public async Task CreateAsync_DraftStatus_CreatesUnpublishedAnket()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var request = new AnketRequest(
            user.Id,
            "Черновик",
            new List<QuestionRequest>(),
            "UNPUBLISH"
        );

        var result = await _anketService.CreateAsync(request);

        Assert.That(result.Status, Is.EqualTo("UNPUBLISH"));
        var saved = await _context.Ankets.SingleAsync(a => a.Id == result.Id);
        Assert.That(saved.Status, Is.EqualTo(Status.UNPUBLISH));
    }

    [Test]
    public async Task GetAllAsync_ReturnsResponseWithFilledAnketsCount()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var anket = CreateAnketWithQuestions(user, "Анкета с ответами");
        anket.FilledAnkets.Add(new FilledAnket(anket));
        anket.FilledAnkets.Add(new FilledAnket(anket));
        _context.Ankets.Add(anket);
        await _context.SaveChangesAsync();

        var result = await _anketService.GetAllAsync();

        Assert.That(result, Has.Count.EqualTo(1));
        Assert.That(result[0].CountOfAnswers, Is.EqualTo(2));
        Assert.That(result[0].Name, Is.EqualTo("Анкета с ответами"));
    }

    #endregion

    #region UpdateStatusAsync

    [Test]
    public async Task UpdateStatusAsync_ExistingAnket_ChangesStatus()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();
        var anket = new Anket("Анкета", user);
        _context.Ankets.Add(anket);
        await _context.SaveChangesAsync();

        var result = await _anketService.UpdateStatusAsync(anket.Id, "UNPUBLISH");

        Assert.That(result, Is.Not.Null);
        Assert.That(result!.Status, Is.EqualTo("UNPUBLISH"));
        var saved = await _context.Ankets.SingleAsync(a => a.Id == anket.Id);
        Assert.That(saved.Status, Is.EqualTo(Status.UNPUBLISH));
    }

    [Test]
    public async Task UpdateStatusAsync_NonExistingAnket_ReturnsNull()
    {
        var result = await _anketService.UpdateStatusAsync(999, "PUBLISH");

        Assert.That(result, Is.Null);
    }

    [Test]
    public void UpdateStatusAsync_InvalidStatus_ThrowsArgumentException()
    {
        Assert.ThrowsAsync<ArgumentException>(async () =>
            await _anketService.UpdateStatusAsync(1, "INVALID"));
    }

    #endregion

    #region DeleteAsync

    [Test]
    public async Task DeleteAsync_ExistingAnket_RemovesIt()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();
        var anket = new Anket("Удаляемая", user);
        _context.Ankets.Add(anket);
        await _context.SaveChangesAsync();

        var result = await _anketService.DeleteAsync(anket.Id);

        Assert.That(result, Is.True);
        Assert.That(await _context.Ankets.FindAsync(anket.Id), Is.Null);
    }

    [Test]
    public async Task DeleteAsync_NonExistingAnket_ReturnsFalse()
    {
        var result = await _anketService.DeleteAsync(999);

        Assert.That(result, Is.False);
    }

    #endregion

    #region SubmitAsync

    [Test]
    public async Task SubmitAsync_ValidAnswers_SavesFilledAnketAndCalculatesScores()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();
        var anket = CreateAnketWithQuestions(user);
        _context.Ankets.Add(anket);
        await _context.SaveChangesAsync();

        var single = anket.Questions[0];
        var multiple = anket.Questions[1];
        var request = new AnketSubmitRequest(new Dictionary<Guid, List<Guid>>
        {
            [single.Id] = new() { single.Answers[0].Id },
            [multiple.Id] = new() { multiple.Answers[0].Id, multiple.Answers[1].Id }
        });

        var result = await _anketService.SubmitAsync(anket.Id, request);

        Assert.That(result, Is.Not.Null);
        Assert.That(result!.TotalScore, Is.EqualTo(10));
        Assert.That(result.MaxScore, Is.EqualTo(10));
        var saved = await _context.FilledAnkets
            .Include(f => f.FilledQuestions)
            .ThenInclude(q => q.FilledAnswers)
            .SingleAsync();
        Assert.That(saved.FilledQuestions, Has.Count.EqualTo(2));
        Assert.That(saved.FilledQuestions[0].FilledAnswers, Has.Count.EqualTo(1));
        Assert.That(saved.FilledQuestions[1].FilledAnswers, Has.Count.EqualTo(2));
    }

    [Test]
    public async Task SubmitAsync_MissingRequiredAnswer_ThrowsException()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();
        var anket = CreateAnketWithQuestions(user);
        _context.Ankets.Add(anket);
        await _context.SaveChangesAsync();

        var request = new AnketSubmitRequest(new Dictionary<Guid, List<Guid>>());

        Assert.ThrowsAsync<InvalidOperationException>(async () =>
            await _anketService.SubmitAsync(anket.Id, request));
        Assert.That(await _context.FilledAnkets.CountAsync(), Is.EqualTo(0));
    }

    [Test]
    public async Task SubmitAsync_UnpublishedAnket_ThrowsException()
    {
        var user = new User("Иван", "ivan@test.com", "hash");
        _context.Users.Add(user);
        await _context.SaveChangesAsync();
        var anket = CreateAnketWithQuestions(user);
        anket.Status = Status.UNPUBLISH;
        _context.Ankets.Add(anket);
        await _context.SaveChangesAsync();

        var request = new AnketSubmitRequest(new Dictionary<Guid, List<Guid>>
        {
            [anket.Questions[0].Id] = new() { anket.Questions[0].Answers[0].Id }
        });

        Assert.ThrowsAsync<InvalidOperationException>(async () =>
            await _anketService.SubmitAsync(anket.Id, request));
    }

    [Test]
    public async Task SubmitAsync_NonExistingAnket_ReturnsNull()
    {
        var request = new AnketSubmitRequest(new Dictionary<Guid, List<Guid>>());

        var result = await _anketService.SubmitAsync(999, request);

        Assert.That(result, Is.Null);
    }

    #endregion

    private static Anket CreateAnketWithQuestions(User user, string name = "Анкета для теста")
    {
        var anket = new Anket(name, user) { Questions = new List<Question>() };

        var single = new Question("Вопрос 1", true, true, QuestionType.SINGLE, anket)
        {
            Answers = new List<Answer>()
        };
        single.Answers.Add(new Answer("Да", 5, single));
        single.Answers.Add(new Answer("Нет", 0, single));

        var multiple = new Question("Вопрос 2", false, true, QuestionType.MULTI, anket)
        {
            Answers = new List<Answer>()
        };
        multiple.Answers.Add(new Answer("Обучение", 2, multiple));
        multiple.Answers.Add(new Answer("Условия", 3, multiple));

        anket.Questions.Add(single);
        anket.Questions.Add(multiple);
        return anket;
    }
}
