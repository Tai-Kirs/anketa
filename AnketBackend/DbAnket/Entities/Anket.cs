using DbAnket.Enums;
using System.Net.NetworkInformation;

namespace DbAnket.Entities
{
    public class Anket
    {
        public Int32 Id { get; set; }
        public String Name { get; set; } = null!;
        public Status Status { get; set; } = Status.UNPUBLISH;
        public DateOnly DateOfLastUpdate { get; set; } = DateOnly.FromDateTime(DateTime.Now);

        public List<Category> Categories { get; set; } = new();
        public List<Question> Questions = null!;
        public List<User> Users = null!;
        public List<FilledAnket> FilledAnkets { get; set; } = new();

        private Anket() { }

        public Anket(String name) : this(name, Status.UNPUBLISH, DateOnly.FromDateTime(DateTime.Now)) { }

        public Anket(String name, Status status) : this(name, status, DateOnly.FromDateTime(DateTime.Now)) { }

        public Anket(String name, Status status, DateOnly dateOfLastUpdate)
        {
            Name = name;
            Status = status;
            DateOfLastUpdate = dateOfLastUpdate;
        }
    }
}
