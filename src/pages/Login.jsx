import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import Navigation from "../components/Navigation";

export default function Login() {
    const [userEmail, setUserEmail] = useState("");
    const [userPassword, setUserPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        const cleanEmail = userEmail.trim();
        if (!cleanEmail || !userPassword) {
            setError("Please fill in both email and password.");
            return;
        }

        setLoading(true);

        try {
            const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
            const response = await axios.post(
                `${apiUrl}/api/login/user`,
                {
                    userEmail: cleanEmail,
                    userPassword,
                },
                {
                    withCredentials: true,
                }
            );

            if (response.data && response.data.token) {
                // Save user identifier for client UI feedback
                localStorage.setItem("userEmail", cleanEmail);

            }

            // Redirect back to home
            navigate("/dashboard");
        } catch (err) {
            if (err.response && err.response.data && err.response.data.error) {
                setError(err.response.data.error);
            } else if (err.response && err.response.data && err.response.data.message) {
                setError(err.response.data.message);
            } else {
                setError("Unable to connect to the server. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col bg-[#EFEDE6] min-h-screen text-black">
            <Navigation />

            <main className="flex flex-1 justify-center items-center px-4 py-12">
                <div className="bg-white shadow-[8px_8px_0_0_#000] p-7 sm:p-9 border-2 border-black w-full max-w-md">
                    {/* Header */}
                    <div className="mb-6">
                        <span className="font-mono text-black/50 text-xs uppercase tracking-wider">
                            / Authentication
                        </span>
                        <h1 className="mt-1 font-['Oswald'] font-bold text-4xl sm:text-5xl uppercase tracking-tight">
                            Log In
                        </h1>
                        <p className="mt-2 text-black/70 text-sm">
                            Access your shortened links, QR codes, and analytics.
                        </p>
                    </div>

                    {/* Error Banner */}
                    {error && (
                        <div
                            role="alert"
                            aria-live="assertive"
                            className="flex items-start gap-2.5 bg-red-50 mb-5 p-3 border-2 border-red-600 font-mono text-red-900 text-xs"
                        >
                            <i className="text-red-600 text-base ri-error-warning-line shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="flex flex-col gap-4.5" noValidate>
                        {/* Email */}
                        <div>
                            <label
                                htmlFor="login-email"
                                className="block mb-1.5 font-mono font-semibold text-black text-xs uppercase"
                            >
                                Email Address
                            </label>
                            <div className="relative">
                                <i className="top-1/2 left-3.5 absolute text-black/40 text-lg -translate-y-1/2 pointer-events-none ri-mail-line" />
                                <input
                                    id="login-email"
                                    type="email"
                                    name="email"
                                    value={userEmail}
                                    onChange={(e) => {
                                        setUserEmail(e.target.value);
                                        setError("");
                                    }}
                                    placeholder="you@domain.com"
                                    autoComplete="email"
                                    inputMode="email"
                                    autoCapitalize="none"
                                    spellCheck="false"
                                    required
                                    className="bg-[#EFEDE6]/40 focus:bg-white py-3 pr-4 pl-11 border-2 border-black focus:outline-none focus:ring-2 focus:ring-black w-full font-mono placeholder:text-black/40 text-sm transition-colors"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <div className="flex justify-between items-center mb-1.5">
                                <label
                                    htmlFor="login-password"
                                    className="font-mono font-semibold text-black text-xs uppercase"
                                >
                                    Password
                                </label>
                            </div>
                            <div className="relative">
                                <i className="top-1/2 left-3.5 absolute text-black/40 text-lg -translate-y-1/2 pointer-events-none ri-lock-2-line" />
                                <input
                                    id="login-password"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    value={userPassword}
                                    onChange={(e) => {
                                        setUserPassword(e.target.value);
                                        setError("");
                                    }}
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                    required
                                    className="bg-[#EFEDE6]/40 focus:bg-white py-3 pr-12 pl-11 border-2 border-black focus:outline-none focus:ring-2 focus:ring-black w-full font-mono placeholder:text-black/40 text-sm transition-colors"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    className="top-1/2 right-3 absolute p-1 text-black/50 hover:text-black text-lg -translate-y-1/2"
                                >
                                    <i className={showPassword ? "ri-eye-off-line" : "ri-eye-line"} />
                                </button>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex justify-center items-center gap-2 bg-[#FFD23F] hover:bg-black disabled:opacity-50 shadow-[4px_4px_0_0_#000] active:shadow-[2px_2px_0_0_#000] mt-2 px-6 py-3.5 border-2 border-black w-full font-['Oswald'] font-bold hover:text-[#FFD23F] text-lg uppercase transition-all active:translate-x-[2px] active:translate-y-[2px] cursor-pointer disabled:cursor-not-allowed"
                        >
                            {loading ? (
                                <>
                                    <i className="text-xl animate-spin ri-loader-4-line" />
                                    <span>Authenticating...</span>
                                </>
                            ) : (
                                <>
                                    <span>Log In</span>
                                    <i className="ri-arrow-right-line text-xl" />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Switch to Register */}
                    <p className="mt-6 font-mono text-black/70 text-xs text-center">
                        Don&apos;t have an account?{" "}
                        <Link
                            to="/signup"
                            className="hover:bg-[#FFD23F] px-1 font-bold text-black underline transition-colors"
                        >
                            Sign up here
                        </Link>
                    </p>
                </div>
            </main>
        </div>
    );
}
