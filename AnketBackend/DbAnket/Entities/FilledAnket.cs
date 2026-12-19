namespace DbAnket.Entities
{
    public class FilledAnket
    {
        public Guid Id { get; set; }
        public DateOnly createdAt { get; set; } = DateOnly.FromDateTime(DateTime.Now);

        public Anket Anket { get; set; } = null!;
        public List<FilledQuestion> FilledQuestions { get; set; } = null!;
    }
}
