using AnketApi.Dto.Requests;
using AnketApi.Interfaces;
using AnketApi.Services;
using DbAnket;
using Microsoft.AspNetCore.Identity.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddDbContext<AnketDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        x => x.MigrationsAssembly("DbAnket")
    ));

builder.Services.AddScoped<IAnketService, AnketService>();
builder.Services.AddScoped<IQuestionService, QuestionService>();
builder.Services.AddScoped<IAnswerService, AnswerService>();
builder.Services.AddScoped<IUserService, UserService>();

builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection("Jwt"));

builder.Services.AddScoped<IJwtService, JwtService>();
builder.Services.AddScoped<IAuthService, AuthService>();

var jwtSettings = builder.Configuration.GetSection("Jwt").Get<JwtSettings>()!;
builder.Services.AddAuthentication("Bearer")
    .AddJwtBearer("Bearer", options =>
    {
        options.TokenValidationParameters = new Microsoft.IdentityModel.Tokens.TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtSettings.Audience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new Microsoft.IdentityModel.Tokens.SymmetricSecurityKey(
                System.Text.Encoding.UTF8.GetBytes(jwtSettings.SecretKey)),
            ClockSkew = TimeSpan.Zero
        };
    });

builder.Services.AddAuthorization();

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins(
                "http://localhost:3000",
                "http://localhost:5173"
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<AnketDbContext>();
        context.Database.EnsureCreated();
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

app.UseCors();

app.MapPost("/anket", async (IAnketService anketService, AnketRequest request) =>
{
    var response = await anketService.CreateAsync(request);

    return Results.Ok(response);
}).WithName("CreateAnket");

app.MapGet("/anket/all", async (IAnketService anketService) =>
{
    var response = await anketService.GetAllAsync();

    return Results.Ok(response);
}).WithName("GetAllAnkets");

app.MapGet("/anket/user/{userId}", async (IAnketService anketService, int userId) =>
{
    var response = await anketService.GetAllByUserIdAsync(userId);

    return Results.Ok(response);
}).WithName("GetAllUserAnkets");

app.MapGet("/anket/{id}", async (IAnketService anketService, int id) =>
{
    try
    {
        var response = await anketService.GetByIdAsync(id);
        return Results.Ok(response);
    }
    catch (InvalidOperationException ex)
    {
        return Results.NotFound(new { message = ex.Message });
    }
}).WithName("GetAnketById");

app.MapPost("/users", async (IUserService userService, UserCreateRequest request) =>
{

    try
    {
        var result = await userService.CreateUserAsync(request);
        return Results.Ok(result);
    }
    catch (Exception ex)
    {
        return Results.BadRequest(ex.Message);
    }
    
}).WithName("CreateUser");

app.MapPost("/users/employer", async (IUserService userService, EmployerCreateRequest request) =>
{

    try
    {
        var result = await userService.CreateEmployerAsync(request);
        return Results.Ok(result);
    }
    catch (Exception ex)
    {
        return Results.BadRequest(ex.Message);
    }

}).WithName("CreateEmployer");

app.MapGet("/users/account/{id}", async (IUserService userService, int id) =>
{
    try
    {
        var response = await userService.GetAccountByIdAsync(id);
        return Results.Ok(response);
    }
    catch(Exception ex)
    {
        return Results.BadRequest(ex.Message);
    }
}).WithName("Account");

app.MapPut("/users/update/{id}", async (IUserService userService, int id, UserUpdateRequest request) =>
{
    try
    {
        var response = await userService.UpdateUserAsync(id, request);
        return Results.Ok(response);
    }
    catch (Exception ex)
    {
        return Results.BadRequest(ex.Message);
    }
}).WithName("UpdateUser");

app.MapPost("/auth/login", async (IAuthService authService, AnketApi.Dto.Requests.LoginRequest request) =>
{
    var result = await authService.LoginAsync(request);
    if (result == null)
        return Results.Unauthorized();

    return Results.Ok(result);
}).WithName("Login");

app.MapPost("/auth/refresh", async (IAuthService authService, RefreshRequest request) =>
{
    var result = await authService.RefreshAsync(request.RefreshToken);
    if (result == null)
        return Results.Unauthorized();

    return Results.Ok(result);
}).WithName("Refresh");

app.MapPost("/auth/logout", async (IAuthService authService, RefreshRequest request) =>
{
    var success = await authService.LogoutAsync(request.RefreshToken);
    if (!success)
        return Results.BadRequest();

    return Results.Ok(new { message = "Выход выполнен успешно" });
}).WithName("Logout");


app.Run();