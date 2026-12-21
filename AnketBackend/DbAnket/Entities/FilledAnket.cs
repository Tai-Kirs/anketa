namespace DbAnket.Entities
{
    public class FilledAnket
    {
        public Guid Id { get; set; }
        public DateOnly createdAt { get; set; } = DateOnly.FromDateTime(DateTime.Now);

        public Anket Anket { get; set; } = null!;
        public List<FilledQuestion> FilledQuestions { get; set; } = null!;

        private FilledAnket() { }

        public FilledAnket(Anket anket)
        {
            Anket = anket;
            FilledQuestions = anket.Questions.Select(q => new FilledQuestion(q)).ToList();
        }
    }
}
