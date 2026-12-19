using AnketApi.Dto.Requests;
using AnketApi.Interfaces;
using AnketApi.Services;
using DbAnket;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddDbContext<AnketDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<IAnketService, AnketService>();

builder.Services.AddScoped<IQuestionService, QuestionService>();

builder.Services.AddScoped<IAnswerService, AnswerService>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<AnketDbContext>();
        context.Database.Migrate();
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "Ошибка при применении миграций.");
    }
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.MapPost("/anket", async (IAnketService anketService, AnketRequest request) =>
{
    var response = await anketService.CreateAsync(request);

    return Results.Ok(response);
})
    .WithName("CreateAnket");

app.MapGet("/anket/all", async (IAnketService anketService) =>
{
    var response = await anketService.GetAllAsync();

    return Results.Ok(response);
})
    .WithName("GetAllAnkets");

app.MapGet("/anket/{id}", async (IAnketService anketService, int id) =>
{
    try
    {
        var response = await anketService.GetByIdAsync(id);
        return Results.Ok(response);
    }
    catch(InvalidOperationException ex)
     {
            return Results.NotFound(new { message = ex.Message });
     }
})
    .WithName("GetAnketById");


app.Run();