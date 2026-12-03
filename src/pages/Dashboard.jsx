import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import baseapi from "../api/base.api";

const ALIAS_PATTERN = /^[A-Za-z0-9_-]{3,30}$/;

const EXPIRE_OPTIONS = [
    { value: "300000", label: "5 Minutes" },
    { value: "3600000", label: "1 Hour" },
    { value: "86400000", label: "24 Hours" },
    { value: "604800000", label: "7 Days" },
    { value: "-1", label: "Never Expires" },
];

const formatExpireLabel = (expireTime) => {
    if (expireTime === -1) return "Never expires";
    if (!expireTime) return "5 min TTL";
    const match = EXPIRE_OPTIONS.find((opt) => Number(opt.value) === Number(expireTime));
    if (match) return `${match.label} TTL`;
    const mins = Math.round(Number(expireTime) / 60000);
    return mins >= 60 ? `${Math.round(mins / 60)}h TTL` : `${mins} min TTL`;
};

export default function Dashboard() {
    const navigate = useNavigate();
    const api = baseapi();

    // Active navigation tab on the left sidebar: 'create' | 'links' | 'analytics'
    const [activeTab, setActiveTab] = useState("create");
    const [sidebarOpen, setSidebarOpen] = useState(true);

    // Links state (populated dynamically from server responses)
    const [links, setLinks] = useState([]);
    const [selectedLinkId, setSelectedLinkId] = useState("");

    // Creation form state
    const [longUrl, setLongUrl] = useState("");
    const [customAlias, setCustomAlias] = useState("");
    const [expireTime, setExpireTime] = useState("300000");
    const [shortUrl, setShortUrl] = useState("");
    const [latestQrCode, setLatestQrCode] = useState("");
    const [copied, setCopied] = useState(false);
    const [formNotification, setFormNotification] = useState("");
    const [formError, setFormError] = useState("");
    const [aliasError, setAliasError] = useState("");
    const [loading, setLoading] = useState(false);
    const [deletingId, setDeletingId] = useState("");
    const [editingId, setEditingId] = useState("");
    const [editOriginalUrl, setEditOriginalUrl] = useState("");
    const [editCustomAlias, setEditCustomAlias] = useState("");
    const [editExpireTime, setEditExpireTime] = useState("300000");
    const [editError, setEditError] = useState("");
    const [editSaving, setEditSaving] = useState(false);
    const [linksNotification, setLinksNotification] = useState("");
    const aliasInputRef = useRef(null);

    // Fetch user links from the backend on mount
    useEffect(() => {
        let ignore = false;

        const loadUserLinks = async () => {
            try {
                const token = localStorage.getItem("loginToken");
                const headers = token ? { Authorization: `Bearer ${token}` } : {};

                const { data } = await axios.get(`${api}/api/getallAuth/links`, {
                    withCredentials: true,
                    headers,
                });

                if (!ignore && data.links && Array.isArray(data.links)) {
                    const formattedLinks = data.links.map((link) => ({
                        id: link._id || link.shortUrl,
                        shortUrl: link.shortUrl,
                        shortCode: link.shortUrl.split("/").filter(Boolean).pop(),
                        originalUrl: link.originalUrl,
                        qrUrl: link.qrCode,
                        expireTime: link.expireTime,
                        clicks: link.clicks || 0,
                        createdAt: link.createdAt
                            ? new Date(link.createdAt).toISOString().split("T")[0]
                            : new Date().toISOString().split("T")[0],
                    }));
                    setLinks(formattedLinks);
                    if (formattedLinks.length > 0) {
                        setSelectedLinkId((prevId) => prevId || formattedLinks[0].id);
                    }
                }
            } catch (err) {
                console.error("Failed to load user links:", err);
            }
        };

        loadUserLinks();

        return () => {
            ignore = true;
        };
    }, [api]);

    const postOrignalUrl = async () => {
        if (!longUrl.trim()) return null;
        setLoading(true);
        setFormError("");
        try {
            const token = localStorage.getItem("loginToken");
            const headers = token ? { Authorization: `Bearer ${token}` } : {};

            const payload = {
                originalUrl: longUrl.trim(),
                expireTime: Number(expireTime),
            };
            if (customAlias.trim()) {
                payload.customAlias = customAlias.trim();
            }

            const { data } = await axios.post(
                `${api}/api/create/shortUrl`,
                payload,
                {
                    withCredentials: true,
                    headers,
                }
            );

            setShortUrl(data.shortUrl);
            setLatestQrCode(data.qrCode);

            return data;
        } catch (err) {
            const message =
                err.response?.data?.error ||
                err.response?.data?.message ||
                "Failed to generate short link.";
            setFormError(message);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const activeLink = links.find((l) => l.id === selectedLinkId) || links[0];

    const validateAlias = (value) => {
        const trimmed = value.trim();
        if (!trimmed) return "";
        if (!ALIAS_PATTERN.test(trimmed)) {
            return "Use 3-30 characters: letters, numbers, hyphens (-), or underscores (_).";
        }
        return "";
    };

    // Handle Link Creation
    const handleCreateLink = async (e) => {
        e.preventDefault();
        setFormError("");

        const aliasValidationError = validateAlias(customAlias);
        if (aliasValidationError) {
            setAliasError(aliasValidationError);
            aliasInputRef.current?.focus();
            return;
        }

        const data = await postOrignalUrl();
        if (!data || !data.shortUrl) return;

        const newLink = {
            id: data._id || data.shortUrl,
            shortUrl: data.shortUrl,
            shortCode: data.shortUrl.split("/").filter(Boolean).pop(),
            originalUrl: data.originalUrl,
            qrUrl: data.qrCode,
            expireTime: data.expireTime ?? Number(expireTime),
            clicks: 0,
            createdAt: new Date().toISOString().split("T")[0],
        };

        setLinks((prev) => [newLink, ...prev]);
        setSelectedLinkId(newLink.id);
        setLongUrl("");
        setCustomAlias("");
        setAliasError("");
        setFormNotification(`Created: ${data.shortUrl}`);
        setTimeout(() => setFormNotification(""), 4000);
    };

    // Handle Copy
    const handleCopy = (slugOrUrl) => {
        const textToCopy = slugOrUrl?.startsWith("http")
            ? slugOrUrl
            : `https://short_link.app/${slugOrUrl}`;
        navigator.clipboard.writeText(textToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Handle Delete
    const handleDeleteLink = async (id, shortUrl) => {
        setDeletingId(id);
        try {
            const token = localStorage.getItem("loginToken");
            const headers = token ? { Authorization: `Bearer ${token}` } : {};

            await axios.delete(`${api}/api/delete/link`, {
                data: { link_id: id || shortUrl },
                withCredentials: true,
                headers,
            });

            const remaining = links.filter((l) => l.id !== id && l.shortUrl !== id && l.shortUrl !== shortUrl);
            setLinks(remaining);
            if (remaining.length > 0) {
                setSelectedLinkId(remaining[0].id);
            } else {
                setSelectedLinkId("");
            }
        } catch (err) {
            console.error("Failed to delete link:", err);
        } finally {
            setDeletingId("");
        }
    };

    const startEditing = (link) => {
        setSelectedLinkId(link.id);
        setEditingId(link.id);
        setEditOriginalUrl(link.originalUrl || "");
        setEditCustomAlias(link.shortCode || "");
        setEditExpireTime(String(link.expireTime ?? 300000));
        setEditError("");
    };

    const cancelEditing = () => {
        setEditingId("");
        setEditError("");
    };

    const handleUpdateLink = async (e, linkId) => {
        e.preventDefault();
        e.stopPropagation();
        setEditError("");

        const aliasValidationError = validateAlias(editCustomAlias);
        if (aliasValidationError) {
            setEditError(aliasValidationError);
            return;
        }

        setEditSaving(true);
        try {
            const token = localStorage.getItem("loginToken");
            const headers = token ? { Authorization: `Bearer ${token}` } : {};

            const payload = {
                originalUrl: editOriginalUrl.trim(),
                expireTime: Number(editExpireTime),
            };
            if (editCustomAlias.trim()) {
                payload.customAlias = editCustomAlias.trim();
            }

            const { data } = await axios.patch(
                `${api}/api/update/link/${linkId}`,
                payload,
                {
                    withCredentials: true,
                    headers,
                }
            );

            const updated = data?.link;
            if (updated) {
                setLinks((prev) =>
                    prev.map((item) =>
                        item.id === linkId
                            ? {
                                  ...item,
                                  shortUrl: updated.shortUrl,
                                  shortCode: updated.shortUrl.split("/").filter(Boolean).pop(),
                                  originalUrl: updated.originalUrl,
                                  qrUrl: updated.qrCode || item.qrUrl,
                                  expireTime: updated.expireTime,
                              }
                            : item
                    )
                );
                setLinksNotification(`Updated: ${updated.shortUrl}`);
                setTimeout(() => setLinksNotification(""), 4000);
            }

            setEditingId("");
        } catch (err) {
            const message =
                err.response?.data?.error ||
                err.response?.data?.message ||
                "Failed to update link.";
            setEditError(message);
        } finally {
            setEditSaving(false);
        }
    };

    // Handle Logout
    const handleLogout = async () => {
        try {
            const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
            await axios.post(`${apiUrl}/api/logout/user`, {}, { withCredentials: true });
        } catch (err) {
            console.error("Backend logout failed:", err);
        }

        // Clean client-accessible cookies
        document.cookie = "loginToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";

        // Clean storage
        localStorage.removeItem("userEmail");
        localStorage.removeItem("token");
        sessionStorage.clear();

        // Redirect to home route
        navigate("/");
    };

    const totalClicks = links.reduce((sum, item) => sum + (item.clicks || 0), 0);

    return (
        <div className="flex lg:flex-row flex-col bg-[#D1D5DB] selection:bg-[#FFD23F] min-h-screen font-sans text-black">
            {/* ═══════════════════════════════════════════════════════════
                LEFT SIDEBAR: Grey Panel with X & 3 Tabs
                (Matching left column in user's diagram)
               ═══════════════════════════════════════════════════════════ */}

            {sidebarOpen && (
                <aside className="flex flex-col justify-between bg-[#C2CAD0] border-black lg:border-r-2 border-b-2 lg:border-b-0 w-full lg:w-64 transition-all shrink-0">
                    {/* Top Section */}
                    <div className="flex flex-col">
                        {/* Header bar with 'X' button */}
                        <div className="flex justify-between items-center bg-[#C2CAD0] px-4 py-3 border-black border-b-2">
                            <span className="font-['Oswald'] font-bold text-xl uppercase tracking-wider">
                                short_link
                            </span>
                            <button
                                type="button"
                                onClick={() => setSidebarOpen(false)}
                                aria-label="Remove Sidebar"
                                className="flex justify-center items-center hover:bg-black border border-transparent hover:border-black w-7 h-7 font-mono font-bold hover:text-white text-base transition-colors cursor-pointer"
                            >
                                X
                            </button>
                        </div>



                        {/* 3 Black Tab Buttons from the sketch */}
                        <div className="flex flex-col gap-2 p-3">
                            <button
                                type="button"
                                onClick={() => setActiveTab("create")}
                                className={`w-full py-3.5 px-4 font-mono text-sm uppercase font-semibold text-center border-2 border-black transition-all cursor-pointer ${activeTab === "create"
                                    ? "bg-black text-[#FFD23F] shadow-[3px_3px_0_0_#000] translate-x-0.5"
                                    : "bg-black text-white hover:bg-[#1f2937]"
                                    }`}
                            >
                                genrate llink
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab("links")}
                                className={`flex justify-between items-center w-full py-3.5 px-4 font-mono text-sm uppercase font-semibold border-2 border-black transition-all cursor-pointer ${activeTab === "links"
                                    ? "bg-black text-[#FFD23F] shadow-[3px_3px_0_0_#000] translate-x-0.5"
                                    : "bg-black text-white hover:bg-[#1f2937]"
                                    }`}
                            >
                                <span>generated links</span>
                                <span className={`px-2 py-0.5 text-xs font-bold border border-black ${activeTab === "links"
                                    ? "bg-[#FFD23F] text-black"
                                    : "bg-white text-black"
                                    }`}>
                                    {links.length}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab("analytics")}
                                className={`w-full py-3.5 px-4 font-mono text-sm uppercase font-semibold text-center border-2 border-black transition-all cursor-pointer ${activeTab === "analytics"
                                    ? "bg-black text-[#FFD23F] shadow-[3px_3px_0_0_#000] translate-x-0.5"
                                    : "bg-black text-white hover:bg-[#1f2937]"
                                    }`}
                            >
                                analytics
                            </button>
                        </div>
                    </div>

                    {/* Bottom Section with horizontal divider line from the diagram */}
                    <div className="bg-[#C2CAD0] p-4 border-black border-t-2">
                        <div className="flex justify-between items-center font-mono text-black/70 text-xs">
                            <span>Total links:</span>
                            <span className="bg-black px-2 py-0.5 font-bold text-white">
                                {links.length}
                            </span>
                        </div>
                    </div>
                </aside>
            )}

            {/* ═══════════════════════════════════════════════════════════
                CENTER AREA: White Canvas Workspace
                (Matching central white area in user's diagram)
               ═══════════════════════════════════════════════════════════ */}
            <main className="flex-1 bg-white p-6 sm:p-10 overflow-y-auto">
                {!sidebarOpen && (
                    <div className="flex items-center mb-6">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="inline-flex items-center gap-2 bg-black hover:bg-[#FFD23F] shadow-[3px_3px_0_0_#000] px-3.5 py-1.5 border-2 border-black font-mono font-bold text-white hover:text-black text-xs uppercase transition-all active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
                        >
                            <i className="ri-menu-2-line" />
                            <span>Show Sidebar</span>
                        </button>
                    </div>
                )}
                {/* ── TAB 1: CREATE LINK ── */}
                {activeTab === "create" && (
                    <div className="flex flex-col gap-6 mx-auto max-w-2xl">
                        <div>
                            <span className="font-mono text-black/50 text-xs uppercase tracking-wider">
                                / Generator
                            </span>
                            <h1 className="mt-1 font-['Oswald'] font-bold text-4xl sm:text-5xl uppercase tracking-tight">
                                Generate Short Link
                            </h1>
                            <p className="mt-1 text-black/70 text-sm">
                                Paste any destination link, set self-destruct time, and add an optional custom alias.
                            </p>
                        </div>

                        {formNotification && (
                            <div
                                role="status"
                                aria-live="polite"
                                className="flex items-center gap-2 bg-emerald-50 p-3 border-2 border-emerald-600 font-mono text-emerald-900 text-xs"
                            >
                                <i className="text-emerald-600 text-base ri-checkbox-circle-fill" aria-hidden="true" />
                                <span>{formNotification}</span>
                            </div>
                        )}

                        {formError && (
                            <div
                                role="alert"
                                aria-live="assertive"
                                className="flex items-center gap-2 bg-red-50 p-3 border-2 border-red-600 font-mono text-red-900 text-xs"
                            >
                                <i className="text-red-600 text-base ri-error-warning-line" aria-hidden="true" />
                                <span>{formError}</span>
                            </div>
                        )}

                        <form onSubmit={handleCreateLink} className="flex flex-col gap-5 bg-white shadow-[6px_6px_0_0_#000] p-6 sm:p-8 border-2 border-black">
                            {/* Destination URL */}
                            <div>
                                <label
                                    htmlFor="gen-long-url"
                                    className="block mb-1.5 font-mono font-bold text-xs uppercase"
                                >
                                    Destination URL (Long Link) <span aria-hidden="true">*</span>
                                </label>
                                <input
                                    id="gen-long-url"
                                    name="originalUrl"
                                    type="url"
                                    value={longUrl}
                                    onChange={(e) => {
                                        setLongUrl(e.target.value);
                                        if (formError) setFormError("");
                                    }}
                                    placeholder="https://example.com/very-long-url-path"
                                    autoCorrect="off"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    enterKeyHint="next"
                                    required
                                    className="bg-[#EFEDE6]/40 focus:bg-white px-4 py-3 border-2 border-black focus:outline-none focus:ring-2 focus:ring-black w-full font-mono placeholder:text-black/40 text-sm"
                                />
                            </div>

                            {/* Custom Alias & Expiration Time */}
                            <div className="gap-4 grid grid-cols-1 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="gen-custom-alias"
                                        className="block mb-1.5 font-mono font-bold text-xs uppercase"
                                    >
                                        Custom Alias (Optional)
                                    </label>
                                    <input
                                        ref={aliasInputRef}
                                        id="gen-custom-alias"
                                        name="customAlias"
                                        type="text"
                                        value={customAlias}
                                        onChange={(e) => {
                                            setCustomAlias(e.target.value);
                                            if (aliasError) setAliasError("");
                                            if (formError) setFormError("");
                                        }}
                                        onBlur={(e) => setAliasError(validateAlias(e.target.value))}
                                        placeholder="my-portfolio"
                                        minLength={3}
                                        maxLength={30}
                                        autoCorrect="off"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        enterKeyHint="done"
                                        aria-invalid={aliasError ? "true" : "false"}
                                        aria-describedby={aliasError ? "alias-help alias-error" : "alias-help"}
                                        className={`bg-[#EFEDE6]/40 focus:bg-white px-4 py-3 border-2 focus:outline-none focus:ring-2 focus:ring-black w-full font-mono placeholder:text-black/40 text-sm ${
                                            aliasError ? "border-red-600" : "border-black"
                                        }`}
                                    />
                                    <p id="alias-help" className="mt-1 font-mono text-[11px] text-black/60">
                                        3-30 chars: letters, numbers, - or _
                                    </p>
                                    {aliasError && (
                                        <p id="alias-error" className="mt-1 font-mono font-semibold text-[11px] text-red-700">
                                            {aliasError}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="gen-expire-time"
                                        className="block mb-1.5 font-mono font-bold text-xs uppercase"
                                    >
                                        Expiration Time
                                    </label>
                                    <select
                                        id="gen-expire-time"
                                        name="expireTime"
                                        value={expireTime}
                                        onChange={(e) => setExpireTime(e.target.value)}
                                        className="bg-[#EFEDE6]/40 focus:bg-white px-4 py-3 border-2 border-black focus:outline-none focus:ring-2 focus:ring-black w-full font-mono text-sm cursor-pointer"
                                    >
                                        {EXPIRE_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="mt-1 font-mono text-[11px] text-black/60">
                                        Link stops redirecting after this window.
                                    </p>
                                </div>
                            </div>

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="bg-[#FFD23F] hover:bg-black disabled:opacity-50 shadow-[4px_4px_0_0_#000] active:shadow-[2px_2px_0_0_#000] py-3.5 border-2 border-black w-full font-['Oswald'] font-bold hover:text-[#FFD23F] text-xl uppercase transition-all active:translate-x-[2px] active:translate-y-[2px] cursor-pointer"
                            >
                                {loading ? "Generating..." : "Generate Short Link"}
                            </button>
                        </form>

                        {/* Server Response Result Card */}
                        {shortUrl && (
                            <div className="flex flex-col gap-4 bg-white shadow-[6px_6px_0_0_#000] p-6 border-2 border-black transition-all">
                                <div className="flex justify-between items-center pb-2 border-black/10 border-b">
                                    <span className="font-mono font-bold text-xs uppercase">
                                        / Generated Short Link & QR
                                    </span>
                                    <span className="bg-emerald-600 px-2 py-0.5 font-mono text-[10px] text-white">
                                        Live Auth Link
                                    </span>
                                </div>

                                {/* Short URL Input & Copy Button */}
                                <div className="flex bg-[#EFEDE6]/40 border-2 border-black">
                                    <input
                                        readOnly
                                        value={shortUrl}
                                        type="url"
                                        className="flex-1 bg-transparent px-4 py-3 focus:outline-none min-w-0 font-mono text-black text-sm"
                                    />
                                    <button
                                        onClick={() => handleCopy(shortUrl)}
                                        type="button"
                                        className={`px-5 border-black border-l-2 font-['Oswald'] text-sm uppercase tracking-wide transition cursor-pointer ${copied
                                            ? "bg-green-400 hover:bg-green-500 text-black"
                                            : "bg-black hover:bg-gray-800 text-white"
                                            }`}
                                    >
                                        {copied ? "Copied" : "Copy"}
                                    </button>
                                </div>

                                {/* QR Code & Quick Details */}
                                {latestQrCode && (
                                    <div className="flex sm:flex-row flex-col items-center gap-5 bg-[#EFEDE6] p-4 border-2 border-black">
                                        <div className="bg-white p-2 border-2 border-black shrink-0">
                                            <img
                                                src={latestQrCode}
                                                alt="Generated QR Code"
                                                className="w-32 h-32 object-contain"
                                            />
                                        </div>
                                        <div className="flex flex-col justify-between gap-3 w-full min-w-0">
                                            <div>
                                                <p className="font-mono font-bold text-xs uppercase">Destination URL:</p>
                                                <p className="font-mono text-black/70 text-xs truncate">
                                                    {activeLink?.originalUrl || "Target link"}
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                <a
                                                    href={latestQrCode}
                                                    download="short-url-qr.png"
                                                    className="bg-black hover:bg-[#FFD23F] px-4 py-2 border-2 border-black font-['Oswald'] text-white hover:text-black text-xs uppercase transition-colors"
                                                >
                                                    Download QR
                                                </a>
                                                <a
                                                    href={shortUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="bg-white hover:bg-black px-4 py-2 border-2 border-black font-['Oswald'] text-black hover:text-white text-xs uppercase transition-colors"
                                                >
                                                    Open Link &rarr;
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* ── TAB 2: GENERATED LINKS LIST ── */}
                {activeTab === "links" && (
                    <div className="flex flex-col gap-6 mx-auto max-w-4xl">
                        <div className="flex justify-between items-end">
                            <div>
                                <span className="font-mono text-black/50 text-xs uppercase tracking-wider">
                                    / All Links
                                </span>
                                <h1 className="mt-1 font-['Oswald'] font-bold text-4xl uppercase tracking-tight">
                                    Generated Links ({links.length})
                                </h1>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveTab("create")}
                                className="bg-[#FFD23F] hover:bg-black shadow-[3px_3px_0_0_#000] px-4 py-2 border-2 border-black font-['Oswald'] font-bold hover:text-[#FFD23F] text-sm uppercase"
                            >
                                + New Link
                            </button>
                        </div>

                        {linksNotification && (
                            <div
                                role="status"
                                aria-live="polite"
                                className="flex items-center gap-2 bg-emerald-50 p-3 border-2 border-emerald-600 font-mono text-emerald-900 text-xs"
                            >
                                <i className="text-emerald-600 text-base ri-checkbox-circle-fill" aria-hidden="true" />
                                <span>{linksNotification}</span>
                            </div>
                        )}

                        {links.length === 0 ? (
                            <div className="bg-[#EFEDE6] shadow-[4px_4px_0_0_#000] p-10 border-2 border-black text-center">
                                <p className="font-['Oswald'] font-bold text-2xl uppercase">No links generated yet</p>
                                <p className="mt-1 font-mono text-black/60 text-xs">Generate your first short link above to see it listed here.</p>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab("create")}
                                    className="bg-black hover:bg-[#FFD23F] shadow-[2px_2px_0_0_#000] mt-4 px-4 py-2 border-2 border-black font-['Oswald'] text-white hover:text-black text-sm uppercase transition-colors"
                                >
                                    Generate Link
                                </button>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3">
                                {links.map((link) => {
                                    const isSelected = link.id === selectedLinkId;
                                    return (
                                        <div
                                            key={link.id}
                                            onClick={() => setSelectedLinkId(link.id)}
                                            className={`border-2 border-black p-4 transition-all cursor-pointer ${isSelected
                                                ? "bg-[#EFEDE6] shadow-[6px_6px_0_0_#000]"
                                                : "bg-white hover:bg-black/5 shadow-[3px_3px_0_0_#000]"
                                                }`}
                                        >
                                            <div className="flex sm:flex-row flex-col justify-between sm:items-center gap-2">
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <p className="font-mono font-bold text-black text-sm">
                                                            {link.shortUrl}
                                                        </p>
                                                        <span className="bg-black shadow-[2px_2px_0_0_#000] px-2 py-0.5 font-mono font-bold text-[#FFD23F] text-xs">
                                                            {link.clicks || 0} clicks
                                                        </span>
                                                    </div>
                                                    <p className="mt-0.5 max-w-md font-mono text-black/60 text-xs truncate">
                                                        {link.originalUrl}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-2 mt-2 sm:mt-0 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleCopy(link.shortUrl);
                                                        }}
                                                        className="bg-black hover:bg-[#FFD23F] px-3 py-1.5 border-2 border-black font-['Oswald'] text-white hover:text-black text-xs uppercase transition-colors cursor-pointer"
                                                    >
                                                        {copied && selectedLinkId === link.id ? "Copied!" : "Copy"}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        aria-expanded={editingId === link.id}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (editingId === link.id) {
                                                                cancelEditing();
                                                            } else {
                                                                startEditing(link);
                                                            }
                                                        }}
                                                        className="bg-[#FFD23F] hover:bg-black px-3 py-1.5 border-2 border-black font-['Oswald'] text-black hover:text-[#FFD23F] text-xs uppercase transition-colors cursor-pointer"
                                                    >
                                                        {editingId === link.id ? "Close" : "Edit"}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={deletingId === link.id}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleDeleteLink(link.id, link.shortUrl);
                                                        }}
                                                        className="bg-red-100 hover:bg-red-600 disabled:opacity-50 px-3 py-1.5 border-2 border-red-600 font-['Oswald'] text-red-900 hover:text-white text-xs uppercase transition-colors cursor-pointer"
                                                    >
                                                        {deletingId === link.id ? "Removing..." : "Remove"}
                                                    </button>
                                                </div>
                                            </div>

                                            {editingId === link.id && (
                                                <form
                                                    onSubmit={(e) => handleUpdateLink(e, link.id)}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="flex flex-col gap-3 bg-white mt-4 p-4 border-2 border-black"
                                                >
                                                    {editError && (
                                                        <div
                                                            role="alert"
                                                            aria-live="assertive"
                                                            className="flex items-center gap-2 bg-red-50 p-2.5 border-2 border-red-600 font-mono text-red-900 text-xs"
                                                        >
                                                            <i className="text-red-600 text-sm ri-error-warning-line" aria-hidden="true" />
                                                            <span>{editError}</span>
                                                        </div>
                                                    )}

                                                    <div>
                                                        <label
                                                            htmlFor={`edit-url-${link.id}`}
                                                            className="block mb-1 font-mono font-bold text-[11px] uppercase"
                                                        >
                                                            Destination URL <span aria-hidden="true">*</span>
                                                        </label>
                                                        <input
                                                            id={`edit-url-${link.id}`}
                                                            name="editOriginalUrl"
                                                            type="url"
                                                            value={editOriginalUrl}
                                                            onChange={(e) => {
                                                                setEditOriginalUrl(e.target.value);
                                                                if (editError) setEditError("");
                                                            }}
                                                            autoCorrect="off"
                                                            autoCapitalize="none"
                                                            spellCheck={false}
                                                            required
                                                            className="bg-[#EFEDE6]/40 focus:bg-white px-3 py-2 border-2 border-black focus:outline-none focus:ring-2 focus:ring-black w-full font-mono text-xs"
                                                        />
                                                    </div>

                                                    <div className="gap-3 grid grid-cols-1 sm:grid-cols-2">
                                                        <div>
                                                            <label
                                                                htmlFor={`edit-alias-${link.id}`}
                                                                className="block mb-1 font-mono font-bold text-[11px] uppercase"
                                                            >
                                                                Custom Alias
                                                            </label>
                                                            <input
                                                                id={`edit-alias-${link.id}`}
                                                                name="editCustomAlias"
                                                                type="text"
                                                                value={editCustomAlias}
                                                                onChange={(e) => {
                                                                    setEditCustomAlias(e.target.value);
                                                                    if (editError) setEditError("");
                                                                }}
                                                                minLength={3}
                                                                maxLength={30}
                                                                autoCorrect="off"
                                                                autoCapitalize="none"
                                                                spellCheck={false}
                                                                className="bg-[#EFEDE6]/40 focus:bg-white px-3 py-2 border-2 border-black focus:outline-none focus:ring-2 focus:ring-black w-full font-mono text-xs"
                                                            />
                                                        </div>

                                                        <div>
                                                            <label
                                                                htmlFor={`edit-expire-${link.id}`}
                                                                className="block mb-1 font-mono font-bold text-[11px] uppercase"
                                                            >
                                                                Expiration Time
                                                            </label>
                                                            <select
                                                                id={`edit-expire-${link.id}`}
                                                                name="editExpireTime"
                                                                value={editExpireTime}
                                                                onChange={(e) => setEditExpireTime(e.target.value)}
                                                                className="bg-[#EFEDE6]/40 focus:bg-white px-3 py-2 border-2 border-black focus:outline-none focus:ring-2 focus:ring-black w-full font-mono text-xs cursor-pointer"
                                                            >
                                                                {EXPIRE_OPTIONS.map((opt) => (
                                                                    <option key={opt.value} value={opt.value}>
                                                                        {opt.label}
                                                                    </option>
                                                                ))}
                                                                {!EXPIRE_OPTIONS.some((opt) => opt.value === editExpireTime) && (
                                                                    <option value={editExpireTime}>
                                                                        {formatExpireLabel(Number(editExpireTime))}
                                                                    </option>
                                                                )}
                                                            </select>
                                                        </div>
                                                    </div>

                                                    <div className="flex justify-end gap-2 mt-1">
                                                        <button
                                                            type="button"
                                                            onClick={cancelEditing}
                                                            className="bg-white hover:bg-black/10 px-4 py-1.5 border-2 border-black font-['Oswald'] text-black text-xs uppercase transition-colors cursor-pointer"
                                                        >
                                                            Cancel
                                                        </button>
                                                        <button
                                                            type="submit"
                                                            disabled={editSaving}
                                                            className="bg-black hover:bg-[#FFD23F] disabled:opacity-50 px-4 py-1.5 border-2 border-black font-['Oswald'] text-white hover:text-black text-xs uppercase transition-colors cursor-pointer"
                                                        >
                                                            {editSaving ? "Saving..." : "Save Changes"}
                                                        </button>
                                                    </div>
                                                </form>
                                            )}

                                            <div className="flex justify-between items-center mt-3 pt-2 border-black/10 border-t font-mono text-black/60 text-xs">
                                                <span>Created: {link.createdAt}</span>
                                                <div className="flex items-center gap-3">
                                                    <span className="bg-white px-2 py-0.5 border border-black/30 text-black">
                                                        {formatExpireLabel(link.expireTime)}
                                                    </span>
                                                    <span className="bg-[#FFD23F]/30 px-2 py-0.5 border border-black/30 font-bold text-black">
                                                        {link.clicks || 0} visits
                                                    </span>
                                                    <span className="text-black/50">Click to view QR &rarr;</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* ── TAB 3: ANALYTICS ── */}
                {activeTab === "analytics" && (
                    <div className="flex flex-col gap-6 mx-auto max-w-4xl">
                        <div>
                            <span className="font-mono text-black/50 text-xs uppercase tracking-wider">
                                / Overview
                            </span>
                            <h1 className="mt-1 font-['Oswald'] font-bold text-4xl uppercase tracking-tight">
                                Link Analytics
                            </h1>
                            <p className="mt-1 text-black/70 text-sm">
                                Session statistics for your generated links.
                            </p>
                        </div>

                        {/* Top KPI Cards */}
                        <div className="gap-4 grid grid-cols-1 sm:grid-cols-3">
                            <div className="bg-[#EFEDE6] shadow-[4px_4px_0_0_#000] p-5 border-2 border-black">
                                <span className="font-mono text-black/60 text-xs uppercase">
                                    Total Clicks
                                </span>
                                <p className="mt-1 font-['Oswald'] font-bold text-4xl">
                                    {totalClicks}
                                </p>
                            </div>

                            <div className="bg-[#EFEDE6] shadow-[4px_4px_0_0_#000] p-5 border-2 border-black">
                                <span className="font-mono text-black/60 text-xs uppercase">
                                    Generated Links
                                </span>
                                <p className="mt-1 font-['Oswald'] font-bold text-4xl">
                                    {links.length}
                                </p>
                            </div>

                            <div className="bg-[#EFEDE6] shadow-[4px_4px_0_0_#000] p-5 border-2 border-black">
                                <span className="font-mono text-black/60 text-xs uppercase">
                                    Selected Link Clicks
                                </span>
                                <p className="mt-1 font-['Oswald'] font-bold text-black text-4xl">
                                    {activeLink?.clicks || 0}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* ═══════════════════════════════════════════════════════════
                RIGHT SIDEBAR: Grey Panel with LOGOUT header & QR Inspector
                (Matching right column in user's diagram)
               ═══════════════════════════════════════════════════════════ */}
            <aside className="flex flex-col justify-between bg-[#C2CAD0] border-black border-t-2 lg:border-t-0 lg:border-l-2 w-full lg:w-80 shrink-0">
                {/* Top Section */}
                <div className="flex flex-col">
                    {/* Header: Solid Black bar with LOGOUT + user icon */}
                    <div className="flex justify-between items-center bg-black px-4 py-3 border-black border-b-2 text-white">
                        <span className="font-['Oswald'] font-bold text-sm uppercase tracking-wider">
                            Dashboard
                        </span>
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="flex items-center gap-2 font-mono font-bold hover:text-[#FFD23F] text-xs uppercase transition-colors cursor-pointer"
                        >
                            <span>LOGOUT</span>
                            <div className="flex justify-center items-center bg-[#C2CAD0] border border-white rounded-full w-6 h-6 font-mono font-bold text-[9px] text-black">
                                ICON
                            </div>
                        </button>
                    </div>

                    {/* QR Code and Active Link Panel */}
                    {activeLink ? (
                        <div className="flex flex-col items-center p-5">
                            {/* QR Title */}
                            <div className="flex justify-between items-center mb-3 w-full">
                                <span className="font-mono font-bold text-black/70 text-xs uppercase">
                                    / QR Code
                                </span>
                                <span className="bg-emerald-600 px-1.5 py-0.5 font-mono text-[10px] text-white">
                                    Live
                                </span>
                            </div>

                            {/* QR <img> Tag */}
                            <div className="bg-white shadow-[4px_4px_0_0_#000] mb-3 p-3 border-2 border-black">
                                <img
                                    src={activeLink.qrUrl}
                                    alt={`QR Code for ${activeLink.shortCode}`}
                                    className="w-44 h-44 object-contain"
                                />
                            </div>

                            {/* Short Code */}
                            <p className="bg-white mb-2 px-2 py-1 border border-black w-full font-mono font-bold text-xs text-center break-all">
                                {activeLink.shortUrl}
                            </p>

                            {/* Clicks & Expiration Badges */}
                            <div className="flex justify-between items-center bg-[#EFEDE6] mb-2 px-3 py-1.5 border border-black w-full font-mono text-xs">
                                <span className="font-bold text-black/70">Total Clicks:</span>
                                <span className="bg-black shadow-[1px_1px_0_0_#000] px-2 py-0.5 font-bold text-[#FFD23F]">
                                    {activeLink.clicks || 0}
                                </span>
                            </div>

                            <div className="flex justify-between items-center bg-white mb-4 px-3 py-1.5 border border-black w-full font-mono text-xs">
                                <span className="font-bold text-black/70">Expiration:</span>
                                <span className="font-bold text-black">
                                    {formatExpireLabel(activeLink.expireTime)}
                                </span>
                            </div>

                            {/* Quick Actions */}
                            <div className="flex flex-col gap-2 w-full">
                                <button
                                    type="button"
                                    onClick={() => handleCopy(activeLink.shortUrl)}
                                    className="flex justify-center items-center gap-1.5 bg-black hover:bg-[#FFD23F] shadow-[2px_2px_0_0_#000] py-2.5 border-2 border-black w-full font-['Oswald'] text-white hover:text-black text-sm uppercase transition-colors cursor-pointer"
                                >
                                    <i className={copied ? "ri-check-line" : "ri-file-copy-line"} />
                                    <span>{copied ? "Copied to Clipboard!" : "Copy Short Link"}</span>
                                </button>

                                {activeLink.qrUrl ? (
                                    <a
                                        href={activeLink.qrUrl}
                                        download={`qr-${activeLink.shortCode || "code"}.png`}
                                        className="bg-white hover:bg-black py-2 border-2 border-black w-full font-['Oswald'] text-black hover:text-white text-sm text-center uppercase transition-colors"
                                    >
                                        Download QR Code
                                    </a>
                                ) : null}

                                {activeLink.originalUrl ? (
                                    <a
                                        href={activeLink.originalUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="bg-white hover:bg-black py-2 border-2 border-black w-full font-['Oswald'] text-black hover:text-white text-sm text-center uppercase transition-colors"
                                    >
                                        Visit Original Link &rarr;
                                    </a>
                                ) : null}
                            </div>

                            {/* Link Info */}
                            <div className="bg-white mt-4 p-3 border-2 border-black w-full font-mono text-xs">
                                <div className="flex items-center gap-1.5 mb-1 font-bold">
                                    <i className="text-emerald-600 ri-checkbox-circle-fill" />
                                    <span>Status:</span>
                                </div>
                                <p className="text-black/70">
                                    Active authenticated short link with QR code.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="p-6 font-mono text-black/50 text-xs text-center">
                            No link selected. Generate a short link to view its QR code.
                        </div>
                    )}
                </div>

                {/* Bottom Section with horizontal divider line from the diagram */}
                <div className="bg-[#C2CAD0] p-4 border-black border-t-2">
                    <p className="font-mono text-[11px] text-black/60 text-center">
                        short_link &copy; {new Date().getFullYear()}
                    </p>
                </div>
            </aside>
        </div>
    );
}

