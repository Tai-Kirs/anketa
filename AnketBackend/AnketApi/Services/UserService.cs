using AnketApi.Dto.Requests;
using AnketApi.Dto.Response;
using AnketApi.Dto.Responses;
using AnketApi.Interfaces;
using DbAnket;
using DbAnket.Entities;
using Microsoft.EntityFrameworkCore;

namespace AnketApi.Services
{
    public class UserService : IUserService
    {
        private readonly AnketDbContext _context;

        private readonly IAuthService _authService;

        public UserService(AnketDbContext context, IAuthService authService)
        {
            _context = context;
            _authService = authService;
        }

        public async Task<EmployerResponse> CreateEmployerAsync(EmployerCreateRequest request)
        {
            var dbUser = _context.Users.FirstOrDefault(u => u.Email == request.Email);

            if (dbUser != null)
            {
                throw new Exception("Пользователь уже существует");
            }

            var user = new User(request.Name, request.Email, request.HeadId);

            await _context.Users.AddAsync(user);
            await _context.SaveChangesAsync();

            return toEmployerCreateResponse(user);
        }

        public async Task<UserCreateResponse> CreateUserAsync(UserCreateRequest request)
        {
            var dbUser = _context.Users.FirstOrDefault(u => u.Email == request.Email);

            if (dbUser != null)
            {
                throw new Exception("Пользователь уже существует");
            }

            var passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);

            var user = new User(request.Name, request.Email, passwordHash);

            await _context.Users.AddAsync(user);
            await _context.SaveChangesAsync();

            var authResponse = await _authService.LoginAsync(new LoginRequest(request.Email, request.Password));

            if (authResponse == null)
            {
                throw new Exception("Вход в учётную запись не осуществлён");
            }

            return toCreateResponse(user, authResponse);
        }

        public async Task<UserAccountResponse> GetAccountByIdAsync(int id)
        {
            return await _context.Users.AsNoTracking().AsSplitQuery().Include(u => u.Ankets).Include(u => u.Employers)
                .Where(u => u.Id == id).Select(u => toAccountResponse(u)).FirstOrDefaultAsync() ?? throw new Exception("No Found: " + id);
        }

        public async Task<UserUpdateResponse> UpdateUserAsync(int id, UserUpdateRequest request)
        {
            var user = _context.Users.FirstOrDefault(u => u.Id == id);

            if (user == null)
            {
                throw new Exception("Пользователь не найден");
            }

            user.Update(request.Name, request.Email);
            await _context.SaveChangesAsync();

            return new UserUpdateResponse(user.Id, user.Name, user.Email);
        }

        public async Task<bool> DeleteEmployerAsync(int id)
        {
            var employer = await _context.Users
                .Include(u => u.Employers)
                .FirstOrDefaultAsync(u => u.Id == id);
            if (employer == null || employer.HeadId == null) return false;
            if (employer.Employers.Any()) return false;

            _context.Users.Remove(employer);
            await _context.SaveChangesAsync();
            return true;
        }

        private static UserCreateResponse toCreateResponse(User user, AuthResponse auth)
        {
            return new UserCreateResponse(user.Id, user.Email, auth.AccessToken, auth.RefreshToken);
        }

        private static EmployerResponse toEmployerCreateResponse(User user)
        {
            return new EmployerResponse(user.Id, user.HeadId, user.Name, user.Email, user.AnswerQuantity);
        }

        private static UserAccountResponse toAccountResponse(User user)
        {
            var employers = user.Employers.Select(e => toEmployerCreateResponse(e)).ToList();
            var ankets = user.Ankets.Select(a => AnketResponse.ToResponse(a)).ToList();

            return new UserAccountResponse(user.Id, user.Name, user.Email, employers, ankets);
        }
    }
}
