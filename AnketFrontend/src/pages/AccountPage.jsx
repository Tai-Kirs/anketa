import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../AuthContext";
import { getUserIdFromToken } from "../utils/getUserIdFromToken";
import EmployerCard from "../components/EmployerCard";
import CreateEmployerModal from "../components/CreateEmployerModal";
import pen from "../assets/icons/pen.svg";
import plus from "../assets/icons/plus.svg";
import "./AccountPage.css";

function AccountPage() {
    const { user, isLoading: isAuthLoading } = useAuth();
    const navigate = useNavigate();

    const [account, setAccount] = useState({ name: "", email: "", employers: [], ankets: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isOpen, setIsOpen] = useState(false);

    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting }
    } = useForm({
        defaultValues: {
            name: "",
            email: ""
        }
    });

    useEffect(() => {
        if (account.name || account.email) {
            reset({
                name: account.name,
                email: account.email
            });
        }
    }, [account.name, account.email, reset]);

    const fetchAccount = (userId) => {
        if (!userId) {
            setLoading(false);
            setError("Не удалось определить пользователя. Войдите в систему заново.");
            return;
        }

        setLoading(true);
        setError(null);

        fetch(`http://localhost:5000/users/account/${userId}`, {
            headers: {
                "Authorization": `Bearer ${localStorage.getItem("access_token")}`
            }
        })
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`Ошибка сервера: ${response.status}`);
                }
                return response.json();
            })
            .then((data) => {
                setAccount({
                    name: data.name,
                    email: data.email,
                    employers: data.employers || [],
                    ankets: data.ankets || []
                });
            })
            .catch((err) => {
                console.error("Ошибка загрузки профиля:", err);
                setError(err.message);
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        // Приоритет 1: user.id из AuthContext
        if (user?.id) {
            fetchAccount(user.id);
            return;
        }

        // Приоритет 2: декодируем токен вручную, если auth загрузился, но user.id нет
        if (!isAuthLoading) {
            const fallbackId = getUserIdFromToken();
            if (fallbackId) {
                fetchAccount(fallbackId);
            } else {
                setLoading(false);
                setError("Не удалось определить пользователя. Войдите в систему заново.");
            }
        }
    }, [user?.id, isAuthLoading]);

    const onSubmit = async (data) => {
        setSaveError(null);
        setIsSaving(true);

        // Берём userId из user.id или fallback
        const currentUserId = user?.id || getUserIdFromToken();

        try {
            const response = await fetch(`http://localhost:5000/users/update/${currentUserId}`, {
                method: "PUT",
                headers: {
                    "Authorization": `Bearer ${localStorage.getItem("access_token")}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: data.name,
                    email: data.email
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            const updatedData = await response.json();

            setAccount((prev) => ({
                ...prev,
                name: updatedData.name || data.name,
                email: updatedData.email || data.email
            }));

            setIsEditing(false);
        } catch (err) {
            console.error("Ошибка при сохранении:", err);
            setSaveError(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleAnketClick = (anketId) => {
        navigate(`/anket/${anketId}`);
    };

    if (isAuthLoading) {
        return <div className="load-state">Загрузка...</div>;
    }

    if (loading) {
        return <div className="load-state">Загрузка профиля...</div>;
    }

    if (error) {
        return (
            <div className="load-state">
                <p>Не удалось загрузить профиль</p>
                <p>{error}</p>
                <button onClick={() => fetchAccount(user?.id || getUserIdFromToken())}>
                    Попробовать снова
                </button>
            </div>
        );
    }

    return (
        <>
            <div className="account-header">
                <div className="account-name-section">
                    <button className="go-back-button" onClick={() => navigate(-1)}>
                        <img alt="Назад" />
                    </button>
                    <div className={"name-section" + (isEditing ? " editing" : "")}>
                        {isEditing ? (
                            <>
                                <input
                                    className="edit-input account-name-input"
                                    {...register("name", {
                                        required: "Имя обязательно для заполнения",
                                        pattern: {
                                            value: /^[a-zA-Zа-яА-ЯёЁ\s\-]+$/,
                                            message: "Только буквы, пробелы и дефисы"
                                        },
                                        onChange: (e) => {
                                            e.target.value = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s\-]/g, "");
                                        }
                                    })}
                                />
                                {errors.name && <span className="error-field">{errors.name.message}</span>}
                            </>
                        ) : (
                            <h1 className="name">{account.name}</h1>
                        )}

                        {isEditing ? (
                            <>
                                <input
                                    className="edit-input account-email-input"
                                    type="email"
                                    {...register("email", {
                                        required: "Почта обязательна для заполнения",
                                        pattern: {
                                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                            message: "Некорректный адрес почты"
                                        }
                                    })}
                                />
                                {errors.email && <span className="error-field">{errors.email.message}</span>}
                            </>
                        ) : (
                            <span className="email">{account.email}</span>
                        )}

                        {saveError && (
                            <span
                                className="error-field"
                                style={{ color: "red", fontSize: "0.875rem", marginTop: "0.5rem" }}
                            >
                                {saveError}
                            </span>
                        )}
                    </div>
                </div>

                <button
                    className="change-button"
                    onClick={isEditing ? handleSubmit(onSubmit) : () => setIsEditing(true)}
                    disabled={isSaving || isSubmitting}
                    title={isEditing ? "Сохранить изменения" : "Редактировать профиль"}
                >
                    {isSaving || isSubmitting ? (
                        <span>...</span>
                    ) : isEditing ? (
                        "Сохранить"
                    ) : (
                        <>
                            <img src={pen} alt="Редактировать" />
                            Редактировать
                        </>
                    )}
                </button>
            </div>

            <div className="account-main-container">
                <div className="lists-container">
                    <div className="employers-container">
                        <h1 className="employers-title">Сотрудники</h1>
                        <div className="employers-list">
                            {account.employers.length === 0 ? (
                                <p className="empty-list">Сотрудники не добавлены</p>
                            ) : (
                                account.employers.map((employer) => (
                                    <EmployerCard key={employer.id} {...employer} />
                                ))
                            )}
                        </div>
                        <button className="create-employer-button" onClick={() => setIsOpen(true)}>
                            <img src={plus} alt="Добавить сотрудника" />
                            Добавить сотрудника
                        </button>
                    </div>
                    <div className="ankets-container">
                        <h1 className="ankets-title">Анкеты</h1>
                        <div className="ankets-list">
                            {account.ankets.length === 0 ? (
                                <p className="empty-list">Анкеты не найдены</p>
                            ) : (
                                account.ankets.map((anket) => (
                                    <div
                                        key={anket.id}
                                        className="anket-element"
                                        onClick={() => handleAnketClick(anket.id)}
                                        style={{ cursor: "pointer" }}
                                    >
                                        {anket.name}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
            <CreateEmployerModal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                onEmployerCreated={() => {
                    const currentUserId = user?.id || getUserIdFromToken();
                    fetchAccount(currentUserId);
                }}
            />
        </>
    );
}

export default AccountPage;