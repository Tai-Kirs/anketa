using AnketApi.Services;
using BenchmarkDotNet.Attributes;
using BenchmarkDotNet.Order;
using DbAnket;
using Microsoft.EntityFrameworkCore;

namespace Benchmarks;

[MemoryDiagnoser]
[Orderer(SummaryOrderPolicy.FastestToSlowest)]
[RankColumn]
public class EfCoreBenchmarks
{
    private const int AnketCount = 300;
    private const int FilledPerAnket = 8;

    private DbContextOptions<AnketDbContext> _options = null!;

    [GlobalSetup]
    public void Setup()
    {
        _options = BenchmarkData.Create(
            $"BenchmarkList_{Guid.NewGuid():N}",
            AnketCount,
            FilledPerAnket,
            out _);
    }

    [Benchmark(Baseline = true)]
    public async Task<int> List_Optimized_NoTrackingProjection()
    {
        using var context = new AnketDbContext(_options);
        var service = new AnketService(context, null!);
        return (await service.GetAllAsync()).Count;
    }

    [Benchmark]
    public async Task<int> List_Legacy_TrackingWithInclude()
    {
        using var context = new AnketDbContext(_options);
        var legacy = new LegacyAnketQueries(context);
        return (await legacy.GetAllWithoutNoTrackingAsync()).Count;
    }

    [Benchmark]
    public async Task<int> List_Legacy_NPlusOneQueries()
    {
        using var context = new AnketDbContext(_options);
        var legacy = new LegacyAnketQueries(context);
        return (await legacy.GetAllWithNPlusOneAsync()).Count;
    }
}

[MemoryDiagnoser]
[Orderer(SummaryOrderPolicy.FastestToSlowest)]
[RankColumn]
public class EfCoreDetailsBenchmarks
{
    private const int AnketCount = 120;
    private const int FilledPerAnket = 40;

    private DbContextOptions<AnketDbContext> _options = null!;
    private int _anketId;

    [GlobalSetup]
    public void Setup()
    {
        _options = BenchmarkData.Create(
            $"BenchmarkDetails_{Guid.NewGuid():N}",
            AnketCount,
            FilledPerAnket,
            out _anketId);
    }

    [Benchmark(Baseline = true)]
    public async Task<int> Details_Optimized_NoTrackingSplitQuery()
    {
        using var context = new AnketDbContext(_options);
        var service = new AnketService(context, null!);
        return (await service.GetByIdAsync(_anketId)).FilledAnswersCount();
    }

    [Benchmark]
    public async Task<int> Details_Legacy_TrackingSingleQuery()
    {
        using var context = new AnketDbContext(_options);
        var legacy = new LegacyAnketQueries(context);
        var result = await legacy.GetByIdWithoutNoTrackingAsync(_anketId);
        return result?.answers.Sum(answer => answer.FilledQuestions.Sum(question => question.Answers.Count)) ?? 0;
    }
}

internal static class AnketProfileBenchmarkExtensions
{
    public static int FilledAnswersCount(this AnketApi.Dto.Response.AnketProfileResponse profile) =>
        profile.answers.Sum(answer => answer.FilledQuestions.Sum(question => question.Answers.Count));
}
