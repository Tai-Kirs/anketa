namespace DbAnket.Entities
{
    public class Answer
    {
        public Guid Id { get; set; }
        public String Name { get; set; } = null!;
        public Int32 Score { get; set; }

        public Question Question { get; set; } = null!;
        public List<FilledAnswer> FilledAnswers { get; set; } = new();

        private Answer() { }

        public Answer(String name, Int32 score, Question question)
        {
            Name = name;
            Score = score;
            Question = question;
        }
    }
}
