using AnketApi.Services;
using DbAnket;
using DbAnket.Enums;
using Microsoft.EntityFrameworkCore;
using NUnit.Framework;

namespace Tests;

[TestFixture]
public class DemoDataSeederTests
{
    [Test]
    public async Task SeedAsync_FreshDatabase_CreatesDemoDataAndIsIdempotent()
    {
        await using var context = TestDbHelper.CreateInMemoryContext(Guid.NewGuid().ToString());

        var firstRun = await DemoDataSeeder.SeedAsync(context);
        var secondRun = await DemoDataSeeder.SeedAsync(context);

        Assert.That(firstRun, Is.True);
        Assert.That(secondRun, Is.False);
        Assert.That(await context.Users.CountAsync(), Is.EqualTo(3));
        Assert.That(await context.Ankets.CountAsync(), Is.EqualTo(5));
        Assert.That(await context.Ankets.CountAsync(a => a.Status == Status.PUBLISH), Is.EqualTo(4));
        Assert.That(await context.Ankets.CountAsync(a => a.Status == Status.UNPUBLISH), Is.EqualTo(1));
        Assert.That(await context.FilledAnkets.CountAsync(), Is.EqualTo(102));

        var manager = await context.Users.SingleAsync(u => u.Email == DemoDataSeeder.ManagerEmail);
        Assert.That(BCrypt.Net.BCrypt.Verify(DemoDataSeeder.ManagerPassword, manager.PasswordHash), Is.True);
        Assert.That(await context.Users.CountAsync(u => u.HeadId == manager.Id), Is.EqualTo(2));

        var anketsWithQuestions = await context.Ankets
            .Include(a => a.Questions)
            .ThenInclude(q => q.Answers)
            .Include(a => a.FilledAnkets)
            .ToListAsync();
        Assert.That(anketsWithQuestions.All(a => a.Questions.Count > 0), Is.True);
        Assert.That(anketsWithQuestions.All(a => a.Questions.All(q => q.Answers.Count > 0)), Is.True);

        var firstAnket = anketsWithQuestions.Single(a => a.Name == "Оценка качества обслуживания клиентов");
        Assert.That(firstAnket.FilledAnkets.Count, Is.EqualTo(34));
        Assert.That(firstAnket.FilledAnkets.Sum(f => f.FilledQuestions.Count), Is.GreaterThan(0));

        var newDemoAnket = anketsWithQuestions.Single(a => a.Name == "Индекс удовлетворённости работой — 2026");
        Assert.That(newDemoAnket.Questions, Has.Count.EqualTo(6));
        Assert.That(newDemoAnket.Questions.Any(q => q.Answers.Count == 8), Is.True);
        Assert.That(newDemoAnket.FilledAnkets.Count, Is.EqualTo(28));
    }
}
