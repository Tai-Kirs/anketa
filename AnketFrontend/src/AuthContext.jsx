import { createContext, useCallback, useState, useEffect, useContext } from 'react';
import { jwtDecode } from 'jwt-decode';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

const decodeUser = (token) => {
    const decoded = jwtDecode(token);
    const id = Number(decoded.userId ?? decoded.nameid ?? decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier']);

    if (!Number.isFinite(id)) {
        throw new Error('В токене отсутствует идентификатор пользователя');
    }

    return {
        id,
        role: decoded.role,
        email: decoded.email ?? decoded.sub ?? decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'],
    };
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });
    const navigate = useNavigate();

    const openAuth = useCallback((mode = 'login') => {
        setAuthModal({ open: true, mode });
    }, []);

    const closeAuth = useCallback(() => {
        setAuthModal((current) => ({ ...current, open: false }));
    }, []);

    const setSession = useCallback((accessToken, refreshToken) => {
        localStorage.setItem('access_token', accessToken);
        if (refreshToken) {
            localStorage.setItem('refresh_token', refreshToken);
        }
        setUser(decodeUser(accessToken));
    }, []);

    useEffect(() => {
        const token = localStorage.getItem('access_token');

        if (token) {
            try {
                setUser(decodeUser(token));
            } catch (error) {
                console.error("Невалидный токен", error);
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
            }
        }
        setIsLoading(false);
    }, []);

    const logout = () => {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
            fetch('http://localhost:5000/auth/logout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken })
            }).catch(() => {});
        }

        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setUser(null);
        navigate('/ankets');
    };

    return (
        <AuthContext.Provider value={{
            user,
            isLoading,
            logout,
            setSession,
            authModal,
            openAuth,
            closeAuth
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth должен использоваться внутри AuthProvider');
    }
    return context;
};
