import { jwtDecode } from "jwt-decode";

export const getUserIdFromToken = () => {
    const token = localStorage.getItem("access_token");
    if (!token) return null;
    try {
        const decoded = jwtDecode(token);
        return decoded.userId ? Number(decoded.userId) : null;
    } catch {
        return null;
    }
};