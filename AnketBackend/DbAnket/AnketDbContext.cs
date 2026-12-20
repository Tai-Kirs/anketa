using DbAnket.Entities;
using DbAnket.Enums;
using Microsoft.EntityFrameworkCore;

namespace DbAnket
{
    public class AnketDbContext : DbContext
    {

        public AnketDbContext() : base() { }

        public AnketDbContext(DbContextOptions<AnketDbContext> options) : base(options) { }

        public DbSet<User> Users { get; set; }
        public DbSet<UserSession> Sessions { get; set; }

        public DbSet<Anket> Ankets { get; set; }
        public DbSet<Category> Categories { get; set; }
        public DbSet<Question> Questions { get; set; }
        public DbSet<Answer> Answers { get; set; }

        public DbSet<FilledAnket> FilledAnkets { get; set; }
        public DbSet<FilledQuestion> FilledQuestions { get; set; }
        public DbSet<FilledAnswer> FilledAnswers { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<User>(entity =>
            {
                entity.HasKey(u => u.Id);

                entity.Property(u => u.Email)
                .HasMaxLength(255)
                .IsRequired();

                entity.Property(u => u.PasswordHash)
                .HasMaxLength(255);

                entity.HasOne(u => u.Head)
                    .WithMany(u => u.Employers)
                    .HasForeignKey(u => u.HeadId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.Property(u => u.Role)
                .HasConversion(
                    v => v.ToString(),
                    v => (Role)Enum.Parse(typeof(Role), v))
                .IsRequired();

                entity.HasMany(u => u.Ankets)
                .WithMany(a => a.Users);
            });

            modelBuilder.Entity<UserSession>(entity =>
            {
                entity.HasKey(us => us.Id);

                entity.Property(us => us.Token)
                .HasMaxLength(200)
                .IsRequired();

                entity.HasOne(us => us.User)
                .WithOne(u => u.Session);
            });

            modelBuilder.Entity<Anket>(entity =>
            {
                entity.HasKey(a => a.Id);

                entity.Property(a => a.Name)
                .HasMaxLength(255)
                .IsRequired();

                entity.Property(a => a.Status)
                .HasConversion(
                    v => v.ToString(),
                    v => (Status)Enum.Parse(typeof(Status), v))
                .IsRequired();

                entity.HasMany(a => a.Categories)
                .WithOne(c => c.Anket)
                .OnDelete(DeleteBehavior.Cascade);

                entity.HasMany(a => a.Questions)
                .WithOne(q => q.Anket)
                .OnDelete(DeleteBehavior.Cascade)
                .IsRequired();

                entity.HasMany(a => a.Users)
                .WithMany(u => u.Ankets);

                entity.HasMany(a => a.FilledAnkets)
                .WithOne(fa => fa.Anket)
                .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<Category>(entity =>
            {
                entity.HasKey(c => c.Id);

                entity.Property(c => c.Name)
                .HasMaxLength(255)
                .IsRequired();

                entity.HasOne(c => c.Anket)
                .WithMany(a => a.Categories);

                entity.HasMany(c => c.Questions)
                .WithOne(q => q.Category)
                .OnDelete(DeleteBehavior.SetNull);
            });

            modelBuilder.Entity<Question>(entity =>
            {
                entity.HasKey(q => q.Id);

                entity.Property(q => q.Name)
                .HasMaxLength(255)
                .IsRequired();

                entity.Property(q => q.IsRequired)
                .IsRequired();

                entity.Property(q => q.IsScore)
                .IsRequired();

                entity.Property(q => q.Type)
                .HasConversion(
                    v => v.ToString(),
                    v => (QuestionType)Enum.Parse(typeof(QuestionType), v))
                .IsRequired();

                entity.HasOne(q => q.Anket)
                .WithMany(a => a.Questions)
                .OnDelete(DeleteBehavior.Cascade)
                .IsRequired();

                entity.HasOne(q => q.Category)
                .WithMany(c => c.Questions)
                .OnDelete(DeleteBehavior.SetNull);

                entity.HasMany(q => q.Answers)
                .WithOne(a => a.Question)
                .OnDelete(DeleteBehavior.Cascade)
                .IsRequired();

                entity.HasMany(q => q.FilledQuestions)
                .WithOne(fq => fq.Question)
                .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<Answer>(entity =>
            {
                entity.HasKey(a => a.Id);

                entity.Property(a => a.Name)
                .HasMaxLength(255)
                .IsRequired();

                entity.Property(a => a.Score)
                .IsRequired();

                entity.HasOne(a => a.Question)
                .WithMany(q => q.Answers)
                .OnDelete(DeleteBehavior.Cascade)
                .IsRequired();

                entity.HasMany(a => a.FilledAnswers)
                .WithOne(fa => fa.Answer)
                .OnDelete(DeleteBehavior.Cascade);
            });


            modelBuilder.Entity<FilledAnket>(entity =>
            {
                entity.HasKey(fa => fa.Id);

                entity.Property(fa => fa.createdAt)
                .IsRequired();

                entity.HasOne(fa => fa.Anket)
                .WithMany(a => a.FilledAnkets)
                .OnDelete(DeleteBehavior.Cascade)
                .IsRequired();

                entity.HasMany(fa => fa.FilledQuestions)
                .WithOne(fq => fq.FilledAnket)
                .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<FilledQuestion>(entity =>
            {
                entity.HasKey(fq => fq.Id);

                entity.HasOne(fq => fq.FilledAnket)
                .WithMany(fa => fa.FilledQuestions)
                .OnDelete(DeleteBehavior.Cascade)
                .IsRequired();

                entity.HasOne(fq => fq.Question)
                .WithMany(q => q.FilledQuestions)
                .OnDelete(DeleteBehavior.Cascade)
                .IsRequired();

                entity.HasMany(fq => fq.FilledAnswers)
                .WithOne(fa => fa.FilledQuestion)
                .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<FilledAnswer>(entity =>
            {
                entity.HasKey(fa => fa.Id);

                entity.Property(fa => fa.Name)
                .HasMaxLength(255)
                .IsRequired();

                entity.HasOne(fa => fa.Answer)
                .WithMany(a => a.FilledAnswers)
                .OnDelete(DeleteBehavior.Cascade)
                .IsRequired();

                entity.HasOne(fa => fa.FilledQuestion)
                .WithMany(fq => fq.FilledAnswers)
                .OnDelete(DeleteBehavior.Cascade)
                .IsRequired();
            });
        }
    }
}
