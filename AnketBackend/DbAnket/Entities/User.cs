using DbAnket.Enums;

namespace DbAnket.Entities
{
    public class User
    {
        public Int32 Id { get; set; }
        public String Email { get; set; } = null!;
        public String HashPassword { get; set; } = null!;
        public Role Role { get; set; } = Role.EMPLOYEE;

        public List<Anket> Ankets { get; set; } = new();
    }
}
