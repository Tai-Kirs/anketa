using DbAnket.Enums;

namespace DbAnket.Entities
{
    public class Question
    {
        public Guid Id { get; set; }
        public String Name { get; set; } = null!;
        public  Boolean IsRequired { get; set; }
        public Boolean IsScore { get; set; }
        public QuestionType Type { get; set; }

        public Anket Anket { get; set; } = null!;
        public Category? Category { get; set; }
        public List<Answer> Answers { get; set; } = null!;
        public List<FilledQuestion> FilledQuestions { get; set; } = new();

        private Question() { }

        public Question(String name, Boolean isRequired, Boolean isScore, QuestionType type, Anket anket)
        {
            Name = name;
            IsRequired = isRequired;
            IsScore = isScore;
            Type = type;
            Anket = anket;
        }
    }
}
