namespace DbAnket.Entities
{
    public class FilledAnswer
    {
        public Guid Id { get; set; }
        public String Name { get; set; } = null!;

        public Answer Answer { get; set; } = null!;
        public FilledQuestion FilledQuestion { get; set; } = null!;

        private FilledAnswer() { }

        public FilledAnswer(Answer answer)
        {
            Answer = answer;
            Name = answer.Name;
        }
    }
}
