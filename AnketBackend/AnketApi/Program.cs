using AnketApi.Dto.Requests;
using AnketApi.Dto.Response;
using AnketApi.Dto.Responses;
using AnketApi.Interfaces;
using AnketApi.OpenApi;
using AnketApi.Services;
using DbAnket;
using Microsoft.AspNetCore.Identity.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Анкета API",
        Version = "v1",
        Description = "REST API сервиса «Анкета»: регистрация и вход, управление анкетами, сотрудниками и личным кабинетом, публичное прохождение и расчёт результатов.\n\n" +
                      "Для защищённых операций используется JWT Bearer: получите access_token в POST /auth/login, нажмите Authorize в Swagger UI и вставьте токен без префикса Bearer. " +
                      "Демо-доступ: manager@anketa.local / anketa_demo_2026."
    });
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "JWT access_token из POST /auth/login. В Swagger UI введите только сам токен — префикс Bearer добавляется автоматически."
    });
    options.OperationFilter<BearerSecurityOperationFilter>();
    options.SupportNonNullableReferenceTypes();
});

builder.Services.AddDbContext<AnketDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        x => x.MigrationsAssembly("DbAnket")
    ));

builder.Services.AddScoped<IAnketService, AnketService>();
builder.Services.AddScoped<LegacyAnketQueries>();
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
        if (builder.Configuration.GetValue("SeedDemoData", true))
        {
            var seeded = await DemoDataSeeder.SeedAsync(context);
            if (seeded)
            {
                var logger = services.GetRequiredService<ILogger<Program>>();
                logger.LogInformation(
                    "Демо-данные добавлены: руководитель {Email}, сотрудники, анкеты и заполнения.",
                    DemoDataSeeder.ManagerEmail
                );
            }
        }
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "Ошибка при применении миграций.");
    }
}

app.UseSwagger();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/swagger/v1/swagger.json", "Анкета API v1");
    options.DocumentTitle = "Анкета API — документация";
    options.DisplayRequestDuration();
    options.EnablePersistAuthorization();
});

app.UseCors();

app.MapPost("/anket", async (IAnketService anketService, AnketRequest request) =>
{
    var response = await anketService.CreateAsync(request);

    return Results.Ok(response);
})
.WithName("CreateAnket")
.WithTags("Анкеты")
.WithSummary("Создать анкету")
.WithDescription("Создаёт анкету от имени пользователя userId. Поле status: PUBLISH (по умолчанию) или UNPUBLISH для черновика. Тип вопроса: 0 — один вариант, 1 — несколько вариантов. Баллы учитываются только при isScore = true.")
.Produces<AnketResponse>(StatusCodes.Status200OK);

app.MapGet("/anket/all", async (IAnketService anketService) =>
{
    var response = await anketService.GetAllAsync();

    return Results.Ok(response);
})
.WithName("GetAllAnkets")
.WithTags("Анкеты")
.WithSummary("Получить все анкеты")
.WithDescription("Возвращает все анкеты с количеством заполнений. Запрос оптимизирован: AsNoTracking и проекция только необходимых полей.")
.Produces<List<AnketResponse>>(StatusCodes.Status200OK);

app.MapGet("/anket/user/{userId}", async (IAnketService anketService, int userId) =>
{
    var response = await anketService.GetAllByUserIdAsync(userId);

    return Results.Ok(response);
})
.WithName("GetAllUserAnkets")
.WithTags("Анкеты")
.WithSummary("Получить анкеты пользователя")
.WithDescription("Возвращает анкеты указанного пользователя. Используется на странице «Список анкет» после входа в профиль.")
.Produces<List<AnketResponse>>(StatusCodes.Status200OK);

app.MapGet("/anket/{id}", async (IAnketService anketService, int id) =>
{
    try
    {
        var response = await anketService.GetByIdAsync(id);
        return Results.Ok(response);
    }
    catch (InvalidOperationException)
    {
        return Results.NotFound(new MessageResponse("Анкета не найдена"));
    }
})
.WithName("GetAnketById")
.WithTags("Анкеты")
.WithSummary("Получить анкету с вопросами и результатами")
.WithDescription("Возвращает карточку анкеты: описание вопросов и вариантов, заполнения, выбранные ответы и баллы. Используется страницами результатов и прохождения.")
.Produces<AnketProfileResponse>(StatusCodes.Status200OK)
.Produces<MessageResponse>(StatusCodes.Status404NotFound);

app.MapPut("/anket/{id}", async (IAnketService anketService, int id, AnketUpdateRequest request) =>
{
    try
    {
        var response = await anketService.UpdateStatusAsync(id, request.Status);
        return response == null
            ? Results.NotFound(new MessageResponse("Анкета не найдена"))
            : Results.Ok(response);
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new MessageResponse(ex.Message));
    }
})
.WithName("UpdateAnketStatus")
.WithTags("Анкеты")
.WithSummary("Изменить статус анкеты")
.WithDescription("Переводит анкету в статус PUBLISH или UNPUBLISH. Дата последнего изменения обновляется автоматически.")
.Produces<AnketResponse>(StatusCodes.Status200OK)
.Produces<MessageResponse>(StatusCodes.Status400BadRequest)
.Produces<MessageResponse>(StatusCodes.Status404NotFound);

app.MapDelete("/anket/{id}", async (IAnketService anketService, int id) =>
{
    var deleted = await anketService.DeleteAsync(id);
    return deleted
        ? Results.Ok(new MessageResponse("Анкета удалена"))
        : Results.NotFound(new MessageResponse("Анкета не найдена"));
})
.WithName("DeleteAnket")
.WithTags("Анкеты")
.WithSummary("Удалить анкету")
.WithDescription("Удаляет анкету и каскадно связанные вопросы, варианты и заполнения.")
.Produces<MessageResponse>(StatusCodes.Status200OK)
.Produces<MessageResponse>(StatusCodes.Status404NotFound);

app.MapPost("/anket/{id}/submit", async (IAnketService anketService, int id, AnketSubmitRequest request) =>
{
    try
    {
        var response = await anketService.SubmitAsync(id, request);
        return response == null
            ? Results.NotFound(new MessageResponse("Анкета не найдена"))
            : Results.Ok(response);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new MessageResponse(ex.Message));
    }
})
.WithName("SubmitAnket")
.WithTags("Прохождение")
.WithSummary("Отправить ответы на анкету")
.WithDescription("Сохраняет заполнение. Ключ answers — идентификатор вопроса, значение — массив идентификаторов выбранных вариантов. Сервер проверяет обязательные вопросы, сам считает итоговый и максимальный балл; черновик заполнить нельзя.")
.Produces<AnketSubmitResponse>(StatusCodes.Status200OK)
.Produces<MessageResponse>(StatusCodes.Status400BadRequest)
.Produces<MessageResponse>(StatusCodes.Status404NotFound);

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
    
})
.WithName("CreateUser")
.WithTags("Аутентификация")
.WithSummary("Зарегистрировать пользователя")
.WithDescription("Создаёт пользователя по имени, почте и паролю (не короче 8 символов) и сразу возвращает JWT-пару access_token / refresh_token.")
.Produces<UserCreateResponse>(StatusCodes.Status200OK)
.Produces<string>(StatusCodes.Status400BadRequest);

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

})
.WithName("CreateEmployer")
.WithTags("Сотрудники")
.WithSummary("Добавить сотрудника")
.WithDescription("Добавляет сотрудника под руководством руководителя head_id. Почта должна быть уникальной.")
.Produces<EmployerResponse>(StatusCodes.Status200OK)
.Produces<string>(StatusCodes.Status400BadRequest);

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
})
.WithName("Account")
.WithTags("Личный кабинет")
.WithSummary("Получить личный кабинет")
.WithDescription("Возвращает профиль пользователя, его сотрудников и список его анкет.")
.Produces<UserAccountResponse>(StatusCodes.Status200OK)
.Produces<string>(StatusCodes.Status400BadRequest);

app.MapDelete("/users/employer/{id}", async (IUserService userService, int id) =>
{
    var deleted = await userService.DeleteEmployerAsync(id);
    return deleted
        ? Results.Ok(new MessageResponse("Сотрудник удалён"))
        : Results.BadRequest(new MessageResponse("Не удалось удалить сотрудника"));
})
.WithName("DeleteEmployer")
.WithTags("Сотрудники")
.WithSummary("Удалить сотрудника")
.WithDescription("Удаляет сотрудника, у которого есть руководитель и нет собственных подчинённых.")
.Produces<MessageResponse>(StatusCodes.Status200OK)
.Produces<MessageResponse>(StatusCodes.Status400BadRequest);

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
})
.WithName("UpdateUser")
.WithTags("Личный кабинет")
.WithSummary("Обновить профиль")
.WithDescription("Обновляет имя и электронную почту пользователя.")
.Produces<UserUpdateResponse>(StatusCodes.Status200OK)
.Produces<string>(StatusCodes.Status400BadRequest);

app.MapPost("/auth/login", async (IAuthService authService, AnketApi.Dto.Requests.LoginRequest request) =>
{
    var result = await authService.LoginAsync(request);
    if (result == null)
        return Results.Unauthorized();

    return Results.Ok(result);
})
.WithName("Login")
.WithTags("Аутентификация")
.WithSummary("Войти в аккаунт")
.WithDescription("Проверяет почту и пароль, создаёт сессию и возвращает access_token (15 минут) и refresh_token (7 дней). Демо-доступ: manager@anketa.local / anketa_demo_2026.")
.Produces<AuthResponse>(StatusCodes.Status200OK)
.Produces(StatusCodes.Status401Unauthorized);

app.MapPost("/auth/refresh", async (IAuthService authService, RefreshRequest request) =>
{
    var result = await authService.RefreshAsync(request.RefreshToken);
    if (result == null)
        return Results.Unauthorized();

    return Results.Ok(result);
})
.WithName("Refresh")
.WithTags("Аутентификация")
.WithSummary("Обновить JWT-токены")
.WithDescription("Обменивает действующий refresh_token на новую пару токенов. Старый refresh_token становится недействительным.")
.Produces<AuthResponse>(StatusCodes.Status200OK)
.Produces(StatusCodes.Status401Unauthorized);

app.MapPost("/auth/logout", async (IAuthService authService, RefreshRequest request) =>
{
    var success = await authService.LogoutAsync(request.RefreshToken);
    if (!success)
        return Results.BadRequest();

    return Results.Ok(new MessageResponse("Выход выполнен успешно"));
})
.WithName("Logout")
.WithTags("Аутентификация")
.WithSummary("Выйти из аккаунта")
.WithDescription("Отзывает переданный refresh_token и завершает сессию пользователя.")
.Produces<MessageResponse>(StatusCodes.Status200OK)
.Produces(StatusCodes.Status400BadRequest);


app.Run();
