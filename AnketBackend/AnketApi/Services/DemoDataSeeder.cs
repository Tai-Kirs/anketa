using DbAnket;
using DbAnket.Entities;
using DbAnket.Enums;
using Microsoft.EntityFrameworkCore;

namespace AnketApi.Services
{
    public static class DemoDataSeeder
    {
        public const string ManagerEmail = "manager@anketa.local";
        public const string ManagerPassword = "anketa_demo_2026";
        public const string EmployeePassword = "anketa_emp_2026";
        public const string FirstEmployeeEmail = "elena@anketa.local";
        public const string SecondEmployeeEmail = "dmitry@anketa.local";

        private sealed record DemoOption(string Name, int Score);
        private sealed record DemoQuestion(
            string Name,
            bool IsRequired,
            bool IsScore,
            QuestionType Type,
            DemoOption[] Options,
            int[] Weights
        );
        private sealed record DemoAnket(
            string Title,
            Status Status,
            int DaysAgo,
            int SubmissionsCount,
            int SpreadDays,
            DemoQuestion[] Questions
        );

        private static readonly DemoQuestion[] ServiceQualityQuestions =
        {
            new(
                "Как вы оцениваете общий уровень обслуживания?",
                true,
                true,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Отлично", 5),
                    new DemoOption("Хорошо", 4),
                    new DemoOption("Удовлетворительно", 3),
                    new DemoOption("Плохо", 1)
                },
                new[] { 46, 30, 16, 8 }
            ),
            new(
                "Какие каналы связи вы использовали?",
                true,
                false,
                QuestionType.MULTI,
                new[]
                {
                    new DemoOption("Онлайн-чат на сайте", 0),
                    new DemoOption("Телефон горячей линии", 0),
                    new DemoOption("Электронная почта", 0),
                    new DemoOption("Telegram-бот", 0)
                },
                new[] { 50, 35, 25, 40 }
            ),
            new(
                "Насколько быстро был решён ваш вопрос?",
                true,
                true,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Менее 15 минут", 5),
                    new DemoOption("В течение часа", 4),
                    new DemoOption("В течение дня", 2),
                    new DemoOption("Более суток", 0)
                },
                new[] { 38, 34, 20, 8 }
            ),
            new(
                "Порекомендуете ли вы нас коллегам?",
                false,
                false,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Да, обязательно", 0),
                    new DemoOption("Скорее да", 0),
                    new DemoOption("Затрудняюсь ответить", 0),
                    new DemoOption("Нет", 0)
                },
                new[] { 48, 30, 15, 7 }
            )
        };

        private static readonly DemoQuestion[] EmployeeSatisfactionQuestions =
        {
            new(
                "Оцените комфорт вашего рабочего пространства",
                true,
                true,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Полностью устраивает", 5),
                    new DemoOption("В целом комфортно", 4),
                    new DemoOption("Требует улучшений", 2)
                },
                new[] { 42, 40, 18 }
            ),
            new(
                "Какие бонусы для вас наиболее важны?",
                true,
                false,
                QuestionType.MULTI,
                new[]
                {
                    new DemoOption("ДМС", 0),
                    new DemoOption("Удалённый формат", 0),
                    new DemoOption("Оплата обучения", 0),
                    new DemoOption("Компенсация спорта", 0),
                    new DemoOption("Премии за результат", 0)
                },
                new[] { 55, 65, 38, 30, 60 }
            ),
            new(
                "Как вы оцениваете взаимодействие внутри команды?",
                true,
                true,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Высокий уровень доверия", 5),
                    new DemoOption("Нормальное рабочее", 3),
                    new DemoOption("Есть сложности", 1)
                },
                new[] { 52, 36, 12 }
            )
        };

        private static readonly DemoQuestion[] TrainingFeedbackQuestions =
        {
            new(
                "Насколько полезным оказался материал курса?",
                true,
                true,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Очень полезно", 5),
                    new DemoOption("Скорее полезно", 4),
                    new DemoOption("Частично полезно", 2)
                },
                new[] { 56, 32, 12 }
            ),
            new(
                "Какой формат занятий вам понравился больше?",
                true,
                false,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Практические воркшопы", 0),
                    new DemoOption("Короткие видеоуроки", 0),
                    new DemoOption("Разбор кейсов", 0)
                },
                new[] { 48, 22, 30 }
            )
        };

        private static readonly DemoQuestion[] SummerEventQuestions =
        {
            new(
                "Какой формат вы предпочитаете?",
                true,
                false,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Выезд на природу", 0),
                    new DemoOption("Городской квест", 0),
                    new DemoOption("Ресторан и квиз", 0)
                },
                new[] { 10, 10, 10 }
            )
        };

        private static readonly DemoQuestion[] WorkSatisfactionQuestions =
        {
            new(
                "Как вы в целом оцениваете удовлетворённость работой?",
                true,
                true,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Полностью удовлетворён", 5),
                    new DemoOption("Скорее удовлетворён", 4),
                    new DemoOption("Затрудняюсь ответить", 3),
                    new DemoOption("Скорее не удовлетворён", 2),
                    new DemoOption("Полностью не удовлетворён", 1)
                },
                new[] { 30, 40, 12, 12, 6 }
            ),
            new(
                "Какие факторы для вас наиболее важны в работе?",
                true,
                false,
                QuestionType.MULTI,
                new[]
                {
                    new DemoOption("Заработная плата", 0),
                    new DemoOption("Карьерный рост", 0),
                    new DemoOption("Обучение и развитие", 0),
                    new DemoOption("Гибкий график", 0),
                    new DemoOption("Удалённая работа", 0),
                    new DemoOption("Отношения в коллективе", 0),
                    new DemoOption("Стабильность компании", 0),
                    new DemoOption("Социальный пакет", 0)
                },
                new[] { 75, 55, 48, 50, 42, 58, 62, 38 }
            ),
            new(
                "Насколько вы согласны с утверждением «Моя работа интересна и разнообразна»?",
                true,
                true,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Полностью согласен", 5),
                    new DemoOption("Скорее согласен", 4),
                    new DemoOption("Нейтрально", 3),
                    new DemoOption("Скорее не согласен", 2),
                    new DemoOption("Полностью не согласен", 1)
                },
                new[] { 26, 38, 18, 12, 6 }
            ),
            new(
                "Как часто вы испытываете перегрузку на работе?",
                true,
                true,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Ежедневно", 1),
                    new DemoOption("Несколько раз в неделю", 2),
                    new DemoOption("Несколько раз в месяц", 3),
                    new DemoOption("Редко", 4),
                    new DemoOption("Никогда", 5)
                },
                new[] { 8, 18, 26, 30, 18 }
            ),
            new(
                "Какой формат работы для вас предпочтителен?",
                true,
                false,
                QuestionType.SINGLE,
                new[]
                {
                    new DemoOption("Офис", 0),
                    new DemoOption("Гибрид", 0),
                    new DemoOption("Удалённо", 0),
                    new DemoOption("Не имеет значения", 0)
                },
                new[] { 24, 42, 24, 10 }
            ),
            new(
                "Что бы вы улучшили в первую очередь?",
                false,
                false,
                QuestionType.MULTI,
                new[]
                {
                    new DemoOption("Условия офиса", 0),
                    new DemoOption("Внутренние коммуникации", 0),
                    new DemoOption("Признание и обратная связь", 0),
                    new DemoOption("Обучение и развитие", 0),
                    new DemoOption("Процессы и инструменты", 0),
                    new DemoOption("Социальные программы", 0)
                },
                new[] { 35, 42, 38, 46, 32, 28 }
            )
        };

        private static readonly DemoAnket[] DemoAnkets =
        {
            new(
                "Индекс удовлетворённости работой — 2026",
                Status.PUBLISH,
                0,
                28,
                21,
                WorkSatisfactionQuestions
            ),
            new(
                "Оценка качества обслуживания клиентов",
                Status.PUBLISH,
                2,
                34,
                28,
                ServiceQualityQuestions
            ),
            new(
                "Удовлетворённость сотрудников условиями труда",
                Status.PUBLISH,
                4,
                24,
                21,
                EmployeeSatisfactionQuestions
            ),
            new(
                "Обратная связь по корпоративному обучению",
                Status.PUBLISH,
                1,
                16,
                14,
                TrainingFeedbackQuestions
            ),
            new(
                "Опрос по планированию летнего мероприятия",
                Status.UNPUBLISH,
                0,
                0,
                0,
                SummerEventQuestions
            )
        };

        public static async Task<bool> SeedAsync(AnketDbContext context)
        {
            var createdAny = false;
            var manager = await context.Users.FirstOrDefaultAsync(u => u.Email == ManagerEmail);
            if (manager == null)
            {
                manager = new User(
                    "Анна Смирнова",
                    ManagerEmail,
                    BCrypt.Net.BCrypt.HashPassword(ManagerPassword),
                    Role.ADMIN
                );
                context.Users.Add(manager);
                await context.SaveChangesAsync();
                createdAny = true;
            }

            var employeeHash = BCrypt.Net.BCrypt.HashPassword(EmployeePassword);
            var newEmployees = false;
            var firstEmployee = await context.Users.FirstOrDefaultAsync(u => u.Email == FirstEmployeeEmail);
            if (firstEmployee == null)
            {
                firstEmployee = new User(
                    "Елена Морозова",
                    FirstEmployeeEmail,
                    manager.Id,
                    employeeHash,
                    Role.EMPLOYEE
                );
                context.Users.Add(firstEmployee);
                newEmployees = true;
                createdAny = true;
            }

            var secondEmployee = await context.Users.FirstOrDefaultAsync(u => u.Email == SecondEmployeeEmail);
            if (secondEmployee == null)
            {
                secondEmployee = new User(
                    "Дмитрий Волков",
                    SecondEmployeeEmail,
                    manager.Id,
                    employeeHash,
                    Role.EMPLOYEE
                );
                context.Users.Add(secondEmployee);
                newEmployees = true;
                createdAny = true;
            }

            if (newEmployees)
            {
                await context.SaveChangesAsync();
            }

            var employees = new[] { firstEmployee, secondEmployee };
            var employeeAnswerCounts = new[]
            {
                firstEmployee.AnswerQuantity,
                secondEmployee.AnswerQuantity
            };
            var existingTitles = await context.Ankets
                .Where(a => a.Users.Any(u => u.Id == manager.Id))
                .Select(a => a.Name)
                .ToListAsync();
            var employeeIndex = 0;
            var random = new Random(20261221);
            var today = DateOnly.FromDateTime(DateTime.Today);

            foreach (var config in DemoAnkets)
            {
                if (existingTitles.Contains(config.Title))
                {
                    continue;
                }

                var anket = new Anket(
                    config.Title,
                    manager,
                    config.Status,
                    today.AddDays(-config.DaysAgo)
                )
                {
                    Questions = new List<Question>()
                };

                foreach (var questionConfig in config.Questions)
                {
                    var question = new Question(
                        questionConfig.Name,
                        questionConfig.IsRequired,
                        questionConfig.IsScore,
                        questionConfig.Type,
                        anket
                    )
                    {
                        Answers = new List<Answer>()
                    };
                    foreach (var option in questionConfig.Options)
                    {
                        question.Answers.Add(new Answer(option.Name, option.Score, question));
                    }
                    anket.Questions.Add(question);
                }

                for (var submissionIndex = 0; submissionIndex < config.SubmissionsCount; submissionIndex++)
                {
                    var dayOffset = random.Next(0, Math.Max(1, config.SpreadDays));
                    var filledQuestions = new List<FilledQuestion>();

                    for (var questionIndex = 0; questionIndex < config.Questions.Length; questionIndex++)
                    {
                        var questionConfig = config.Questions[questionIndex];
                        var question = anket.Questions[questionIndex];
                        var selected = new List<Answer>();

                        if (questionConfig.Type == QuestionType.MULTI)
                        {
                            for (var optionIndex = 0; optionIndex < questionConfig.Options.Length; optionIndex++)
                            {
                                if (random.Next(1, 101) <= questionConfig.Weights[optionIndex])
                                {
                                    selected.Add(question.Answers[optionIndex]);
                                }
                            }
                            if (selected.Count == 0)
                            {
                                selected.Add(question.Answers[0]);
                            }
                        }
                        else
                        {
                            var optionIndex = WeightedPick(random, questionConfig.Weights);
                            selected.Add(question.Answers[optionIndex]);
                        }

                        var filledQuestion = new FilledQuestion(question)
                        {
                            FilledAnswers = selected
                                .Select(answer => new FilledAnswer(answer))
                                .ToList()
                        };
                        filledQuestions.Add(filledQuestion);
                    }

                    var filledAnket = new FilledAnket(anket)
                    {
                        createdAt = today.AddDays(-dayOffset),
                        FilledQuestions = filledQuestions
                    };
                    anket.FilledAnkets.Add(filledAnket);

                    employeeAnswerCounts[employeeIndex % employees.Length]++;
                    employeeIndex++;
                }

                context.Ankets.Add(anket);
                createdAny = true;
            }

            firstEmployee.AnswerQuantity = employeeAnswerCounts[0];
            secondEmployee.AnswerQuantity = employeeAnswerCounts[1];

            if (createdAny)
            {
                await context.SaveChangesAsync();
            }

            return createdAny;
        }

        private static int WeightedPick(Random random, int[] weights)
        {
            var sum = weights.Sum();
            if (sum <= 0)
            {
                return 0;
            }

            var value = random.Next(1, sum + 1);
            var accumulated = 0;
            for (var index = 0; index < weights.Length; index++)
            {
                accumulated += weights[index];
                if (value <= accumulated)
                {
                    return index;
                }
            }
            return 0;
        }
    }
}
