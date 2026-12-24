using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace AnketApi.OpenApi;

public sealed class BearerSecurityOperationFilter : IOperationFilter
{
    private static readonly HashSet<string> PublicOperations = new(StringComparer.OrdinalIgnoreCase)
    {
        "POST /users",
        "POST /auth/login",
        "POST /auth/refresh",
        "POST /auth/logout"
    };

    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        var method = context.ApiDescription.HttpMethod ?? string.Empty;
        var path = "/" + (context.ApiDescription.RelativePath ?? string.Empty).TrimStart('/');
        if (PublicOperations.Contains($"{method} {path}"))
        {
            return;
        }

        operation.Security = new List<OpenApiSecurityRequirement>
        {
            new()
            {
                [new OpenApiSecuritySchemeReference("Bearer", context.Document, null)] = new List<string>()
            }
        };
    }
}
