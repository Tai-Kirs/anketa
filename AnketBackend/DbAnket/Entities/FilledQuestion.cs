namespace DbAnket.Entities
{
    public class FilledQuestion
    {
        public Guid Id { get; set; }

        public FilledAnket FilledAnket { get; set; } = null!;
        public Question Question { get; set; } = null!;
        public List<FilledAnswer> FilledAnswers { get; set; } = null!;

        private FilledQuestion() { }

        public FilledQuestion(Question question)
        {
            Question = question;
            FilledAnswers = question.Answers.Select(a => new FilledAnswer(a)).ToList();
        }
    }
}
