using AnketApi.Dto.Requests;
using AnketApi.Dto.Response;
using AnketApi.Interfaces;
using DbAnket;
using DbAnket.Entities;
using DbAnket.Enums;
using Microsoft.EntityFrameworkCore;

namespace AnketApi.Services
{
    public class AnketService : IAnketService
    {
        private readonly AnketDbContext dbContext;
        private readonly IQuestionService questionService;

        public AnketService(AnketDbContext dbContext, IQuestionService questionService)
        {
            this.dbContext = dbContext;
            this.questionService = questionService;
        }

        public async Task<AnketResponse> CreateAsync(AnketRequest request)
        {
            using var transaction = await dbContext.Database.BeginTransactionAsync();

            try
            {
                var response = await CreateAnket(request);

                await transaction.CommitAsync();

                return response;
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task<List<AnketResponse>> GetAllAsync()
        {
            // Проекция вместо Include: из БД читаются только нужные поля,
            // а количество ответов считается на стороне SQL.
            var rows = await dbContext.Ankets.AsNoTracking()
                .OrderBy(a => a.Id)
                .Select(a => new
                {
                    a.Id,
                    a.Name,
                    a.Status,
                    CountOfAnswers = a.FilledAnkets.Count,
                    a.DateOfLastUpdate
                })
                .ToListAsync();

            return rows.Select(a => new AnketResponse(
                a.Id,
                a.Name,
                a.Status.ToString(),
                a.CountOfAnswers,
                a.DateOfLastUpdate
            )).ToList();
        }

        public async Task<List<AnketResponse>> GetAllWithTrackingAsync()
        {
            return await dbContext.Ankets.Include(a => a.FilledAnkets)
                .Select(a => AnketResponse.ToResponse(a)).ToListAsync();
        }

        public async Task<List<AnketResponse>> GetAllByUserIdAsync(int userId)
        {
            var rows = await dbContext.Ankets.AsNoTracking()
                .Where(a => a.Users.Any(u => u.Id == userId))
                .OrderBy(a => a.Id)
                .Select(a => new
                {
                    a.Id,
                    a.Name,
                    a.Status,
                    CountOfAnswers = a.FilledAnkets.Count,
                    a.DateOfLastUpdate
                })
                .ToListAsync();

            return rows.Select(a => new AnketResponse(
                a.Id,
                a.Name,
                a.Status.ToString(),
                a.CountOfAnswers,
                a.DateOfLastUpdate
            )).ToList();
        }

        public async Task<AnketProfileResponse> GetByIdAsync(int id)
        {
            var anket = await dbContext.Ankets.AsNoTracking()
                .AsSplitQuery()
                .Include(a => a.Questions)
                .ThenInclude(q => q.Answers)
                .Include(a => a.FilledAnkets)
                .ThenInclude(fa => fa.FilledQuestions)
                .ThenInclude(fq => fq.FilledAnswers)
                .ThenInclude(fa => fa.Answer)
                .Include(a => a.FilledAnkets)
                .ThenInclude(fa => fa.FilledQuestions)
                .ThenInclude(fq => fq.Question)
                .FirstOrDefaultAsync(a => a.Id == id);
            if (anket == null)
                throw new InvalidOperationException("Anket not found");

            return AnketProfileResponse.ToResponse(anket);
        }

        public async Task<AnketResponse?> UpdateStatusAsync(int id, string status)
        {
            if (!Enum.TryParse<Status>(status, true, out var nextStatus))
                throw new ArgumentException("Некорректный статус анкеты");

            var anket = await dbContext.Ankets
                .Include(a => a.FilledAnkets)
                .FirstOrDefaultAsync(a => a.Id == id);
            if (anket == null) return null;

            anket.Status = nextStatus;
            anket.DateOfLastUpdate = DateOnly.FromDateTime(DateTime.Now);
            await dbContext.SaveChangesAsync();

            return AnketResponse.ToResponse(anket);
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var anket = await dbContext.Ankets.FindAsync(id);
            if (anket == null) return false;

            dbContext.Ankets.Remove(anket);
            await dbContext.SaveChangesAsync();
            return true;
        }

        public async Task<AnketSubmitResponse?> SubmitAsync(int id, AnketSubmitRequest request)
        {
            var anket = await dbContext.Ankets
                .Include(a => a.Questions)
                .ThenInclude(q => q.Answers)
                .FirstOrDefaultAsync(a => a.Id == id);
            if (anket == null) return null;
            if (anket.Status != Status.PUBLISH)
                throw new InvalidOperationException("Анкета не опубликована и недоступна для заполнения");

            var rawAnswers = request.Answers ?? new Dictionary<Guid, List<Guid>>();
            var filledQuestions = new List<FilledQuestion>();
            var totalScore = 0;
            var maxScore = 0;

            foreach (var question in anket.Questions)
            {
                var selectedIds = rawAnswers.TryGetValue(question.Id, out var ids) && ids != null
                    ? ids.Distinct().ToList()
                    : new List<Guid>();

                if (question.Type == QuestionType.SINGLE)
                    selectedIds = selectedIds.Take(1).ToList();

                var selectedAnswers = selectedIds
                    .Select(answerId => question.Answers.FirstOrDefault(a => a.Id == answerId))
                    .Where(a => a != null)
                    .Cast<Answer>()
                    .ToList();

                if (question.IsRequired && selectedAnswers.Count == 0)
                    throw new InvalidOperationException($"Пожалуйста, ответьте на обязательный вопрос: «{question.Name}»");
                if (selectedAnswers.Count == 0)
                    continue;

                if (question.IsScore)
                {
                    totalScore += selectedAnswers.Sum(a => a.Score);
                    maxScore += question.Type == QuestionType.MULTI
                        ? question.Answers.Sum(a => a.Score)
                        : question.Answers.Select(a => a.Score).DefaultIfEmpty(0).Max();
                }

                filledQuestions.Add(new FilledQuestion(question)
                {
                    FilledAnswers = selectedAnswers
                        .Select(a => new FilledAnswer(a))
                        .ToList()
                });
            }

            var filledAnket = new FilledAnket(anket)
            {
                FilledQuestions = filledQuestions,
                createdAt = DateOnly.FromDateTime(DateTime.Now)
            };

            await dbContext.FilledAnkets.AddAsync(filledAnket);
            await dbContext.SaveChangesAsync();

            return new AnketSubmitResponse(
                totalScore,
                maxScore,
                "Спасибо! Ваши ответы успешно сохранены."
            );
        }

        private async Task<AnketResponse> CreateAnket(AnketRequest request)
        {
            var user = await dbContext.Users.FindAsync(request.Userid);
            if (user == null)
                throw new InvalidOperationException("User not found");

            var anket = request.ToAnket(user);

            await dbContext.Ankets.AddAsync(anket);
            await dbContext.SaveChangesAsync();

            foreach(var question in request.Questions)
            {
                await questionService.CreateAsync(question, anket);
            }

            return AnketResponse.ToResponse(anket);
        }
    }
}
