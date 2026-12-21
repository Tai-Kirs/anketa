namespace DbAnket.Entities
{
    public class Category
    {
        public Int32 Id { get; set; }
        public String Name { get; set; } = null!;

        public Anket Anket { get; set; } = null!;
        public List<Question> Questions { get; set; } = new();
    }
}
