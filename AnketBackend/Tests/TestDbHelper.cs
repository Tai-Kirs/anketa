using DbAnket;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Tests;

public static class TestDbHelper
{
    public static AnketDbContext CreateInMemoryContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<AnketDbContext>()
            .UseInMemoryDatabase(databaseName: dbName)
            .ConfigureWarnings(warnings =>
                warnings.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;

        var context = new AnketDbContext(options);
        context.Database.EnsureCreated();
        return context;
    }
}