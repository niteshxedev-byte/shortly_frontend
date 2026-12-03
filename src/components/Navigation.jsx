import { Link } from "react-router-dom";

const Navigation = () => {
    return (
        <nav className="flex justify-between items-center px-4 py-3 border-b w-full h-16 navigation">
            <Link to="/" className="flex items-center gap-2 shrink-0">
                <img src="/icon.svg" alt="short_link logo" className="w-8 h-8" />
                <h3 className="font-extrabold text-2xl font_oswald">short_link</h3>
            </Link>

            <div className="flex items-center gap-3">
                <Link
                    to="/dashboard"
                    className="px-3 py-1.5 font-mono font-medium text-sm hover:underline"
                >
                    Dashboard
                </Link>
                <Link
                    to="/login"
                    className="px-3 py-1.5 font-mono font-medium text-sm hover:underline"
                >
                    Login
                </Link>
                <Link
                    to="/signup"
                    className="bg-black hover:bg-gray-800 px-4 py-1.5 rounded-full font-medium text-white text-sm transition"
                >
                    Sign up
                </Link>
            </div>
        </nav>
    );
};

export default Navigation;
