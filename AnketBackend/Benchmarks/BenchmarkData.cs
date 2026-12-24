using DbAnket;
using DbAnket.Entities;
using DbAnket.Enums;
using Microsoft.EntityFrameworkCore;

namespace Benchmarks;

public static class BenchmarkData
{
    public static DbContextOptions<AnketDbContext> Create(
        string databaseName,
        int anketCount,
        int filledPerAnket,
        out int lastAnketId)
    {
        var options = new DbContextOptionsBuilder<AnketDbContext>()
            .UseInMemoryDatabase(databaseName)
            .Options;

        using var context = new AnketDbContext(options);
        context.Database.EnsureDeleted();
        context.Database.EnsureCreated();

        var owner = new User("Владелец", "owner@benchmark.local", "hash", Role.ADMIN);
        context.Users.Add(owner);

        var ankets = new List<Anket>(anketCount);
        for (var i = 0; i < anketCount; i++)
        {
            var anket = new Anket(
                $"Анкета {i + 1}",
                owner,
                i % 5 == 0 ? Status.UNPUBLISH : Status.PUBLISH,
                DateOnly.FromDateTime(DateTime.Today.AddDays(-(i % 30)))
            );
            anket.Questions = new List<Question>();

            for (var q = 0; q < 2; q++)
            {
                var question = new Question(
                    $"Вопрос {q + 1}",
                    q == 0,
                    q == 0,
                    QuestionType.SINGLE,
                    anket)
                {
                    Answers = new List<Answer>()
                };
                question.Answers.Add(new Answer("Да", 5, question));
                question.Answers.Add(new Answer("Нет", 0, question));
                anket.Questions.Add(question);
            }

            for (var f = 0; f < filledPerAnket; f++)
            {
                anket.FilledAnkets.Add(new FilledAnket(anket)
                {
                    createdAt = DateOnly.FromDateTime(DateTime.Today.AddDays(-(f % 14)))
                });
            }

            ankets.Add(anket);
        }

        context.Ankets.AddRange(ankets);
        context.SaveChanges();

        lastAnketId = ankets[^1].Id;
        return options;
    }
}
