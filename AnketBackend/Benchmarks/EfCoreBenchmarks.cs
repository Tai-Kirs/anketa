using AnketApi.Dto.Response;
using BenchmarkDotNet.Attributes;
using BenchmarkDotNet.Order;
using DbAnket;
using DbAnket.Entities;
using DbAnket.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Benchmarks;

[MemoryDiagnoser]
[Orderer(SummaryOrderPolicy.FastestToSlowest)]
[RankColumn]
public class EfCoreBenchmarks
{
    private DbContextOptions<AnketDbContext> _options = null!;

    private const int AnketCount = 500;
    private const int FilledAnketCount = 10;

    [GlobalSetup]
    public void Setup()
    {
        // Создаём БД ОДИН раз и заполняем данными
        var setupOptions = new DbContextOptionsBuilder<AnketDbContext>()
            .UseInMemoryDatabase(databaseName: "BenchmarkDb")
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;

        using var setupContext = new AnketDbContext(setupOptions);
        setupContext.Database.EnsureCreated();

        setupContext.Ankets.RemoveRange(setupContext.Ankets);
        setupContext.FilledAnkets.RemoveRange(setupContext.FilledAnkets);
        setupContext.SaveChanges();

        var owner = new User("Owner", "owner@test.com", "hash", Role.ADMIN);
        setupContext.Users.Add(owner);
        setupContext.SaveChanges();

        var ankets = new List<Anket>();
        for (int i = 0; i < AnketCount; i++)
        {
            var anket = new Anket($"Анкета {i}", owner);
            anket.Users.Add(owner);
            ankets.Add(anket);
        }
        setupContext.Ankets.AddRange(ankets);
        setupContext.SaveChanges();


        // Сохраняем options для переиспользования
        _options = new DbContextOptionsBuilder<AnketDbContext>()
            .UseInMemoryDatabase(databaseName: "BenchmarkDb")
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;
    }

    // ✅ НОВЫЙ контекст для каждой итерации — честное сравнение
    [IterationSetup]
    public void IterationSetup()
    {
        // Ничего не делаем — контекст создаётся внутри каждого бенчмарка
    }

    [Benchmark(Baseline = true)]
    public async Task<List<AnketResponse>> GetAllAsync_WithNoTracking()
    {
        using var context = new AnketDbContext(_options);  // ← новый контекст!
        return await context.Ankets
            .AsNoTracking()
            .Include(a => a.FilledAnkets)
            .Select(a => AnketResponse.ToResponse(a))
            .ToListAsync();
    }

    [Benchmark]
    public async Task<List<AnketResponse>> GetAllAsync_WithTracking()
    {
        using var context = new AnketDbContext(_options);  // ← новый контекст!
        return await context.Ankets
            .Include(a => a.FilledAnkets)
            .Select(a => AnketResponse.ToResponse(a))
            .ToListAsync();
    }

    [Benchmark]
    public async Task<List<Anket>> GetAllEntities_WithNoTracking()
    {
        using var context = new AnketDbContext(_options);  // ← новый контекст!
        return await context.Ankets
            .AsNoTracking()
            .Include(a => a.FilledAnkets)
            .ToListAsync();
    }

    [Benchmark]
    public async Task<List<Anket>> GetAllEntities_WithTracking()
    {
        using var context = new AnketDbContext(_options);  // ← новый контекст!
        return await context.Ankets
            .Include(a => a.FilledAnkets)
            .ToListAsync();
    }
}