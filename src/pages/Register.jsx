import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import Navigation from "../components/Navigation";

export default function Register() {
    const [userName, setUserName] = useState("");
    const [userEmail, setUserEmail] = useState("");
    const [userPassword, setUserPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        const cleanName = userName.trim();
        const cleanEmail = userEmail.trim();

        if (!cleanName || !cleanEmail || !userPassword) {
            setError("All fields are required.");
            return;
        }

        if (userPassword.length < 6) {
            setError("Password must be at least 6 characters long.");
            return;
        }

        setLoading(true);

        try {
            const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
            const response = await axios.post(
                `${apiUrl}/api/create/user`,
                {
                    userName: cleanName,
                    userEmail: cleanEmail,
                    userPassword,
                }
            );

            if (response.status === 201 || (response.data && response.data.message)) {
                setSuccess("Account created successfully! Redirecting to login...");
                setTimeout(() => {
                    navigate("/login");
                }, 1500);
            }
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
                            / New Account
                        </span>
                        <h1 className="mt-1 font-['Oswald'] font-bold text-4xl sm:text-5xl uppercase tracking-tight">
                            Sign Up
                        </h1>
                        <p className="mt-2 text-black/70 text-sm">
                            Create your free account to track clicks and set link expiry.
                        </p>
                    </div>

                    {/* Success Banner */}
                    {success && (
                        <div
                            role="status"
                            aria-live="polite"
                            className="flex items-start gap-2.5 bg-emerald-50 mb-5 p-3 border-2 border-emerald-600 font-mono text-emerald-900 text-xs"
                        >
                            <i className="text-emerald-600 text-base ri-checkbox-circle-line shrink-0" />
                            <span>{success}</span>
                        </div>
                    )}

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
                    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                        {/* Name */}
                        <div>
                            <label
                                htmlFor="register-name"
                                className="block mb-1.5 font-mono font-semibold text-black text-xs uppercase"
                            >
                                Full Name
                            </label>
                            <div className="relative">
                                <i className="top-1/2 left-3.5 absolute text-black/40 text-lg -translate-y-1/2 pointer-events-none ri-user-line" />
                                <input
                                    id="register-name"
                                    type="text"
                                    name="name"
                                    value={userName}
                                    onChange={(e) => {
                                        setUserName(e.target.value);
                                        setError("");
                                    }}
                                    placeholder="e.g. John Doe"
                                    autoComplete="name"
                                    required
                                    className="bg-[#EFEDE6]/40 focus:bg-white py-3 pr-4 pl-11 border-2 border-black focus:outline-none focus:ring-2 focus:ring-black w-full font-mono placeholder:text-black/40 text-sm transition-colors"
                                />
                            </div>
                        </div>

                        {/* Email */}
                        <div>
                            <label
                                htmlFor="register-email"
                                className="block mb-1.5 font-mono font-semibold text-black text-xs uppercase"
                            >
                                Email Address
                            </label>
                            <div className="relative">
                                <i className="top-1/2 left-3.5 absolute text-black/40 text-lg -translate-y-1/2 pointer-events-none ri-mail-line" />
                                <input
                                    id="register-email"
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
                            <label
                                htmlFor="register-password"
                                className="block mb-1.5 font-mono font-semibold text-black text-xs uppercase"
                            >
                                Password
                            </label>
                            <div className="relative">
                                <i className="top-1/2 left-3.5 absolute text-black/40 text-lg -translate-y-1/2 pointer-events-none ri-lock-2-line" />
                                <input
                                    id="register-password"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    value={userPassword}
                                    onChange={(e) => {
                                        setUserPassword(e.target.value);
                                        setError("");
                                    }}
                                    placeholder="At least 6 characters"
                                    autoComplete="new-password"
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
                                    <span>Creating Account...</span>
                                </>
                            ) : (
                                <>
                                    <span>Create Account</span>
                                    <i className="ri-arrow-right-line text-xl" />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Switch to Login */}
                    <p className="mt-6 font-mono text-black/70 text-xs text-center">
                        Already have an account?{" "}
                        <Link
                            to="/login"
                            className="hover:bg-[#FFD23F] px-1 font-bold text-black underline transition-colors"
                        >
                            Log in here
                        </Link>
                    </p>
                </div>
            </main>
        </div>
    );
}

