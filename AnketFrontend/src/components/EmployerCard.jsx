import x from '../assets/icons/x.svg';

function EmployerCard({
    name,
    email,
    answer_quantity = 0,
    onDelete
}) {
    return (
        <div className="flex w-full items-center justify-between gap-4 rounded-[20px] border border-ink/15 bg-white px-[1.15rem] py-[0.9rem]">
            <div className="flex min-w-0 flex-col gap-[0.15rem]">
                <span className="text-[1.2rem] font-medium text-ink">{name}</span>
                <span className="break-words text-[0.95rem] text-ink/70">{email}</span>
            </div>
            <div className="flex shrink-0 items-center gap-[0.85rem]">
                <div className="flex items-center gap-[0.4rem]">
                    <span className="text-[0.875rem] text-ink/50">Собрано ответов:</span>
                    <span className="text-[1.15rem] font-semibold text-ink">{answer_quantity}</span>
                </div>
                {onDelete && (
                    <button
                        type="button"
                        className="flex cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-1 opacity-55 transition-opacity duration-150 hover:opacity-100"
                        title="Удалить сотрудника"
                        aria-label={`Удалить сотрудника ${name}`}
                        onClick={() => onDelete()}
                    >
                        <img className="block" src={x} alt="Удалить" width="20" height="20" />
                    </button>
                )}
            </div>
        </div>
    );
}

export default EmployerCard;
