using DbAnket.Enums;

namespace DbAnket.Entities
{
    public class User
    {
        public Int32 Id { get; set; }
        public String Name { get; set; } = null!;
        public String Email { get; set; } = null!;
        public String? PasswordHash { get; set; }
        public Role Role { get; set; } = Role.EMPLOYEE;
        public Int32 AnswerQuantity { get; set; }

        public int? HeadId { get; set; }
        public User? Head { get; set; }
        public List<User> Employers { get; set; } = new();

        public List<Anket> Ankets { get; set; } = new();
        public UserSession? Session { get; set; }

        private User() { }

        public User(string name, string email, string? passwordHash = null, Role role = Role.EMPLOYEE)
        {
            Name = name;
            Email = email;
            PasswordHash = passwordHash;
            Role = role;
        }

        public User(string name, string email, Int32 headId, string? passwordHash = null, Role role = Role.EMPLOYEE)
        {
            Name = name;
            Email = email;
            HeadId = headId;
            PasswordHash = passwordHash;
            Role = role;
        }

        public void Update(string name, string email)
        {
            Name = name;
            Email = email;
        }
    }
}
