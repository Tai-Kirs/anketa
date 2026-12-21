using DbAnket.Enums;
using System.Net.NetworkInformation;

namespace DbAnket.Entities
{
    public class Anket
    {
        public Int32 Id { get; set; }
        public String Name { get; set; } = null!;
        public Status Status { get; set; } = Status.PUBLISH;
        public DateOnly DateOfLastUpdate { get; set; } = DateOnly.FromDateTime(DateTime.Now);

        public List<Category> Categories { get; set; } = new();
        public List<Question> Questions = null!;
        public List<User> Users = null!;
        public List<FilledAnket> FilledAnkets { get; set; } = new();

        private Anket() { }

        public Anket(String name, User user) : this(name, user, Status.PUBLISH, DateOnly.FromDateTime(DateTime.Now)) { }

        public Anket(String name, User user, Status status) : this(name, user, status, DateOnly.FromDateTime(DateTime.Now)) { }

        public Anket(String name, User user, Status status, DateOnly dateOfLastUpdate)
        {
            Name = name;
            Users = new List<User> { user };
            Status = status;
            DateOfLastUpdate = dateOfLastUpdate;
        }
    }
}
