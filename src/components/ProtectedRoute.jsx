import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import axios from "axios";

export default function ProtectedRoute({ children }) {
    const [authStatus, setAuthStatus] = useState("loading"); // "loading" | "authenticated" | "unauthenticated"

    useEffect(() => {
        let isMounted = true;

        const checkAuth = async () => {
            try {
                const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
                const response = await axios.get(`${apiUrl}/api/auth/verify`, {
                    withCredentials: true,
                });

                if (isMounted) {
                    if (response.data && response.data.authenticated) {
                        setAuthStatus("authenticated");
                    } else {
                        setAuthStatus("unauthenticated");
                    }
                }
            } catch {
                if (isMounted) {
                    setAuthStatus("unauthenticated");
                }
            }
        };

        checkAuth();

        return () => {
            isMounted = false;
        };
    }, []);

    // While verifying the cookie with the server
    if (authStatus === "loading") {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-[#EFEDE6] text-black">
                <div className="bg-white border-2 border-black p-6 shadow-[6px_6px_0_0_#000] flex items-center gap-3 font-mono text-sm">
                    <i className="ri-loader-4-line animate-spin text-xl text-black" />
                    <span>Verifying session security...</span>
                </div>
            </div>
        );
    }

    // If not authenticated, redirect to /login
    if (authStatus === "unauthenticated") {
        return <Navigate to="/login" replace />;
    }

    // If authenticated, allow access to Dashboard
    return children;
}
