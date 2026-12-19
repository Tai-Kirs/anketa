FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["DbAnket/DbAnket.csproj", "DbAnket/"]
COPY ["AnketApi/AnketApi.csproj", "AnketApi/"]
RUN dotnet restore "AnketApi/AnketApi.csproj"

COPY . .
RUN dotnet publish "AnketApi/AnketApi.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENTRYPOINT ["dotnet", "AnketApi.dll"]