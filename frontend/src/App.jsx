import { useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const SESSION_KEY = "campusai_session_v2";

const DEPARTMENTS = [
  "IT & Network Department",
  "Hostel Administration",
  "Academic Affairs Office",
  "Campus Maintenance",
  "Central Library",
];

const DEPT_SHORT = {
  "Hostel Administration": "Hostel",
  "IT & Network Department": "IT & Wi-Fi",
  "Academic Affairs Office": "Academics",
  "Central Library": "Library",
  "Campus Maintenance": "Maintenance",
};

const STATUSES = [
  "AI Analyzed",
  "Admin Verified",
  "Routed",
  "In Progress",
  "Resolved",
];

const LIFECYCLE_STAGES = [
  "Submitted",
  "AI Analyzed",
  "Admin Verified",
  "Routed",
  "In Progress",
  "Resolved",
];

const DEMO_SAMPLES = [
  {
    label: "Wi-Fi Issue",
    location: "Hostel Block B, 2nd Floor",
    text: "Wi-Fi router is not working in Hostel Block B since morning and students cannot attend online classes.",
  },
  {
    label: "Hostel Water",
    location: "Hostel Block A, Washroom",
    text: "Water is leaking heavily from the hostel bathroom pipe and there is no hot water in the geyser.",
  },
  {
    label: "Lab Projector",
    location: "Academic Block, Room 204",
    text: "Classroom projector HDMI port is broken and screen keeps flickering during lectures.",
  },
];

const formatDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function App() {
  // Persisted session: null | { role: "student" | "admin", ...profile }
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Login form state
  const [loginTab, setLoginTab] = useState("student");
  const [loginName, setLoginName] = useState("");
  const [loginRoll, setLoginRoll] = useState("");
  const [loginBranch, setLoginBranch] = useState("B.Tech CSE (AI & ML)");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginAdminName, setLoginAdminName] = useState("Campus Administrator");
  const [loginKey, setLoginKey] = useState("");
  const [loginError, setLoginError] = useState("");

  // Shared app state
  const [complaints, setComplaints] = useState([]);
  const [apiOnline, setApiOnline] = useState(true);
  const [toast, setToast] = useState(null);

  // Student view state
  const [studentTab, setStudentTab] = useState("submit"); // submit | history | profile
  const [location, setLocation] = useState("");
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [studentSearch, setStudentSearch] = useState("");
  const [studentStatusFilter, setStudentStatusFilter] = useState("");

  // Admin view state
  const [adminNav, setAdminNav] = useState("Dashboard");
  const [adminSearch, setAdminSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterDept, setFilterDept] = useState("");
  const [noteModal, setNoteModal] = useState(null); // complaint object being edited
  const [noteText, setNoteText] = useState("");

  // Editable profile draft
  const [profileDraft, setProfileDraft] = useState({});

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      setProfileDraft(user);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, [user]);

  const fetchComplaints = async () => {
    try {
      const res = await fetch(`${API_URL}/complaints`);
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      setComplaints(data);
      setApiOnline(true);
    } catch {
      setApiOnline(false);
    }
  };

  useEffect(() => {
    if (user) fetchComplaints();
  }, [user]);

  // ---------------- AUTH HANDLERS ----------------
  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError("");

    if (loginTab === "student") {
      if (loginName.trim().length < 2 || loginRoll.trim().length < 3) {
        setLoginError("Enter a valid student name and roll number.");
        return;
      }
      setUser({
        role: "student",
        name: loginName.trim(),
        rollNumber: loginRoll.trim(),
        branch: loginBranch.trim() || "B.Tech CSE (AI & ML)",
        email: loginEmail.trim() || `${loginRoll.trim().toLowerCase()}@college.edu`,
        joinedAt: new Date().toLocaleDateString("en-IN"),
      });
      setStudentTab("submit");
      showToast(`Welcome, ${loginName.trim()}!`);
    } else {
      if (loginKey.trim() !== "campusai_admin_2026") {
        setLoginError("Invalid Admin Security Key. (Use: campusai_admin_2026)");
        return;
      }
      setUser({
        role: "admin",
        name: loginAdminName.trim() || "Campus Administrator",
        title: "Chief Grievance Coordinator",
        email: "admin@campusai.edu",
        department: "Central Administration",
        adminKey: loginKey.trim(),
      });
      setAdminNav("Dashboard");
      showToast("Signed in to Admin Dashboard");
    }
  };

  const handleLogout = () => {
    setUser(null);
    setLastResult(null);
    setLoginKey("");
    setLoginError("");
  };

  const handleProfileSave = (e) => {
    e.preventDefault();
    setUser((prev) => ({ ...prev, ...profileDraft }));
    showToast("Profile updated successfully");
  };

  // ---------------- API HANDLERS ----------------
  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    if (text.trim().length < 5) {
      showToast("Please describe your issue in at least 5 characters.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/complaints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_name: user.name,
          roll_number: user.rollNumber,
          location: location.trim(),
          text: text.trim(),
        }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setLastResult(data);
      setLocation("");
      setText("");
      await fetchComplaints();
      showToast(`Complaint #${data.id} submitted & AI-routed!`);
    } catch {
      showToast("Could not connect to backend. Is FastAPI running?", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminUpdate = async (complaint, updates) => {
    try {
      // Preserve existing status unless explicitly updated
      const payload = {
        status: updates.status ?? complaint.status,
        ...updates,
      };
      const res = await fetch(`${API_URL}/complaints/${complaint.id}/verify`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": user.adminKey,
        },
        body: JSON.stringify(payload),
      });
      if (res.status === 403) {
        showToast("403 Unauthorized: Check your Admin Key in Settings.", "error");
        return;
      }
      if (!res.ok) throw new Error("Update failed");
      await fetchComplaints();
      showToast(`Complaint #${complaint.id} updated`);
    } catch {
      showToast("Update failed. Check backend connection.", "error");
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteModal) return;
    await handleAdminUpdate(noteModal, { admin_notes: noteText.trim() });
    setNoteModal(null);
    setNoteText("");
  };

  const handleExportCSV = () => {
    const headers = [
      "ID",
      "Student Name",
      "Roll Number",
      "Location",
      "Complaint",
      "AI Category",
      "Assigned Department",
      "Priority",
      "Status",
      "Admin Notes",
      "Created At",
    ];
    const rows = complaints.map((c) =>
      [
        c.id,
        c.student_name,
        c.roll_number,
        c.location,
        `"${(c.text || "").replace(/"/g, '""')}"`,
        c.predicted_category,
        c.assigned_department,
        c.predicted_priority,
        c.status,
        `"${(c.admin_notes || "").replace(/"/g, '""')}"`,
        c.created_at,
      ].join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `campusai_complaints_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported complaints to CSV");
  };

  // ---------------- STYLE HELPERS ----------------
  const priorityPill = (p) => {
    if (p === "High") return "bg-[#E96A59] text-white";
    if (p === "Medium") return "bg-[#F4B942] text-white";
    return "bg-[#7BB8E8] text-white";
  };

  const statusPill = (s) => {
    if (s === "Resolved") return "bg-[#25A18E] text-white";
    if (s === "In Progress") return "bg-[#2563EB] text-white";
    if (s === "Admin Verified" || s === "Routed") return "bg-[#0EA5E9] text-white";
    return "bg-[#2B9EB3] text-white";
  };

  const getInitials = (name = "U") =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  // ---------------- COMPUTED ANALYTICS ----------------
  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter((c) => c.status === "AI Analyzed").length;
    const resolved = complaints.filter((c) => c.status === "Resolved").length;
    const high = complaints.filter((c) => c.predicted_priority === "High").length;
    const med = complaints.filter((c) => c.predicted_priority === "Medium").length;
    const low = complaints.filter((c) => c.predicted_priority === "Low").length;
    const autoRoutedPct =
      total > 0 ? Math.round(((total - pending) / total) * 100) || 100 : 0;

    const deptCounts = DEPARTMENTS.map((dept) => {
      const items = complaints.filter((c) => c.assigned_department === dept);
      return {
        full: dept,
        label: DEPT_SHORT[dept] || dept,
        count: items.length,
        high: items.filter((i) => i.predicted_priority === "High").length,
        resolved: items.filter((i) => i.status === "Resolved").length,
        pending: items.filter((i) => i.status !== "Resolved").length,
      };
    });
    const maxDept = Math.max(...deptCounts.map((d) => d.count), 1);

    const statusCounts = STATUSES.map((s) => ({
      label: s,
      count: complaints.filter((c) => c.status === s).length,
    }));

    return {
      total,
      pending,
      resolved,
      high,
      med,
      low,
      autoRoutedPct,
      deptCounts,
      maxDept,
      statusCounts,
    };
  }, [complaints]);

  // Toast component
  const ToastBanner = toast ? (
    <div
      className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white flex items-center gap-2 ${
        toast.type === "error" ? "bg-red-600" : "bg-slate-900"
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${
          toast.type === "error" ? "bg-red-200" : "bg-teal-400"
        }`}
      />
      {toast.message}
    </div>
  ) : null;

  // =========================================================================
  // 1. LOGIN PAGE (STUDENT & ADMIN)
  // =========================================================================
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0B1426] flex items-center justify-center p-4">
        {ToastBanner}
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-[#0F1B33] p-7 text-center">
            <div className="inline-flex items-center gap-2 mb-1">
              <span className="w-3 h-3 rounded-full bg-teal-400" />
              <h1 className="text-2xl font-bold text-white tracking-wide">
                Campus<span className="text-teal-400">AI</span>
              </h1>
            </div>
            <p className="text-slate-400 text-xs">
              AI-Powered College Complaint Management System
            </p>
          </div>

          <div className="grid grid-cols-2 border-b border-slate-200">
            <button
              type="button"
              onClick={() => {
                setLoginTab("student");
                setLoginError("");
              }}
              className={`py-3.5 text-sm font-semibold transition ${
                loginTab === "student"
                  ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/50"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginTab("admin");
                setLoginError("");
              }}
              className={`py-3.5 text-sm font-semibold transition ${
                loginTab === "admin"
                  ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/50"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Admin Login
            </button>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            {loginTab === "student" ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    placeholder="e.g., Rahul Sharma"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Roll Number / Student ID *
                  </label>
                  <input
                    type="text"
                    value={loginRoll}
                    onChange={(e) => setLoginRoll(e.target.value)}
                    placeholder="e.g., 2301201530011"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Branch / Course
                    </label>
                    <input
                      type="text"
                      value={loginBranch}
                      onChange={(e) => setLoginBranch(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      College Email
                    </label>
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="optional"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Admin Name
                  </label>
                  <input
                    type="text"
                    value={loginAdminName}
                    onChange={(e) => setLoginAdminName(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Admin Security Key (`X-Admin-Key`) *
                  </label>
                  <input
                    type="password"
                    value={loginKey}
                    onChange={(e) => setLoginKey(e.target.value)}
                    placeholder="Enter admin key"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </>
            )}

            {loginError && (
              <div className="text-xs text-red-600 bg-red-50 border border-red-200 p-2.5 rounded-lg">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm transition shadow"
            >
              {loginTab === "student"
                ? "Sign In to Student Portal"
                : "Sign In to Admin Dashboard"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. STUDENT PORTAL (SUBMIT + PREVIOUS COMPLAINTS + PROFILE)
  // =========================================================================
  if (user.role === "student") {
    const myComplaints = complaints.filter(
      (c) => c.roll_number.toLowerCase() === user.rollNumber.toLowerCase()
    );
    const filteredMine = myComplaints.filter((c) => {
      const matchSearch =
        c.text.toLowerCase().includes(studentSearch.toLowerCase()) ||
        c.location.toLowerCase().includes(studentSearch.toLowerCase()) ||
        String(c.id).includes(studentSearch);
      const matchStatus = !studentStatusFilter || c.status === studentStatusFilter;
      return matchSearch && matchStatus;
    });

    const myResolved = myComplaints.filter((c) => c.status === "Resolved").length;
    const myPending = myComplaints.length - myResolved;

    return (
      <div className="min-h-screen flex bg-[#F4F6FA] text-slate-800">
        {ToastBanner}

        {/* Student Sidebar */}
        <aside className="w-60 bg-[#0B1426] text-slate-300 flex flex-col justify-between p-4 shrink-0">
          <div>
            <div className="flex items-center gap-2 px-3 py-4 mb-4">
              <span className="w-3 h-3 rounded-full bg-teal-400" />
              <h1 className="text-xl font-bold text-white">
                Campus<span className="text-teal-400">AI</span>
              </h1>
            </div>
            <nav className="space-y-1">
              {[
                { id: "submit", label: "Submit Complaint" },
                { id: "history", label: `My Complaints (${myComplaints.length})` },
                { id: "profile", label: "My Profile" },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setStudentTab(item.id)}
                  className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium transition ${
                    studentTab === item.id
                      ? "bg-blue-600 text-white shadow"
                      : "hover:bg-slate-800 text-slate-300"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-2">
            <div className="px-3">
              <p className="text-xs font-semibold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-slate-400 truncate">{user.rollNumber}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-2 rounded-lg text-sm text-red-400 hover:bg-slate-800 transition"
            >
              Logout
            </button>
          </div>
        </aside>

        {/* Student Main Content */}
        <div className="flex-1 flex flex-col overflow-x-hidden">
          <header className="bg-white px-8 py-4 border-b border-slate-200 flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {studentTab === "submit" && "Submit a New Complaint"}
                {studentTab === "history" && "My Previous Complaints"}
                {studentTab === "profile" && "Student Profile"}
              </h2>
              <p className="text-xs text-slate-500">
                {user.branch} • Roll No: {user.rollNumber}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={fetchComplaints}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 font-medium"
              >
                Refresh Status
              </button>
              <button
                onClick={() => setStudentTab("profile")}
                className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-full text-xs font-semibold"
              >
                <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[11px]">
                  {getInitials(user.name)}
                </span>
                {user.name}
              </button>
            </div>
          </header>

          {!apiOnline && (
            <div className="bg-red-600 text-white text-xs text-center py-2 font-medium">
              Backend offline — Start FastAPI with `uvicorn main:app --reload` in your backend folder.
            </div>
          )}

          <main className="p-8 max-w-5xl w-full mx-auto space-y-6">
            {/* TAB 1: SUBMIT COMPLAINT */}
            {studentTab === "submit" && (
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-slate-500">
                    Describe your issue clearly. Our NLP + Linear SVM model automatically classifies, prioritizes, and routes it.
                  </p>
                  <div className="flex gap-2">
                    {DEMO_SAMPLES.map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => {
                          setLocation(s.location);
                          setText(s.text);
                        }}
                        className="text-xs bg-slate-100 hover:bg-blue-50 hover:text-blue-700 px-2.5 py-1 rounded-lg border border-slate-200 transition"
                      >
                        Try: {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleSubmitComplaint} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Campus Location *
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g., Hostel Block B, Room 204, Central Library"
                      className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Complaint Details *
                    </label>
                    <textarea
                      rows="4"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Explain the issue clearly so AI routes it accurately..."
                      className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold px-6 py-2.5 rounded-lg text-sm transition shadow"
                  >
                    {submitting ? "Analyzing with AI..." : "Submit Complaint"}
                  </button>
                </form>

                {lastResult && (
                  <div className="p-5 bg-teal-50 border border-teal-200 rounded-xl space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-teal-900">
                        Complaint #{lastResult.id} Submitted & AI-Analyzed!
                      </p>
                      <span
                        className={`px-3 py-0.5 rounded-full text-xs font-semibold ${priorityPill(
                          lastResult.predicted_priority
                        )}`}
                      >
                        {lastResult.predicted_priority} Priority
                      </span>
                    </div>
                    <p className="text-slate-700">
                      <strong>AI Category:</strong> {lastResult.predicted_category} •{" "}
                      <strong>Routed To:</strong> {lastResult.assigned_department}
                    </p>
                    <button
                      onClick={() => setStudentTab("history")}
                      className="text-xs font-semibold text-teal-700 underline"
                    >
                      Track live progress in My Complaints →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: PREVIOUS COMPLAINTS WITH 6-STAGE TRACKER */}
            {studentTab === "history" && (
              <div className="space-y-4">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-wrap gap-3 items-center justify-between">
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search your complaints by ID, text, or location..."
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm flex-1 min-w-[220px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <select
                    value={studentStatusFilter}
                    onChange={(e) => setStudentStatusFilter(e.target.value)}
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
                  >
                    <option value="">All Statuses</option>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredMine.length === 0 ? (
                  <div className="bg-white p-10 rounded-2xl text-center border border-slate-100">
                    <p className="text-slate-500 text-sm mb-3">
                      No complaints found for roll number {user.rollNumber}.
                    </p>
                    <button
                      onClick={() => setStudentTab("submit")}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg text-xs font-semibold"
                    >
                      Submit Your First Complaint
                    </button>
                  </div>
                ) : (
                  filteredMine.map((c) => {
                    const currentIdx = Math.max(LIFECYCLE_STAGES.indexOf(c.status), 1);
                    return (
                      <div
                        key={c.id}
                        className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-4"
                      >
                        <div className="flex flex-wrap justify-between items-start gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">#{c.id}</span>
                              <span className="text-xs text-slate-400">
                                {formatDate(c.created_at)}
                              </span>
                            </div>
                            <p className="font-semibold text-slate-800 mt-1">{c.text}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Location: {c.location} • Department: {c.assigned_department}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold ${priorityPill(
                                c.predicted_priority
                              )}`}
                            >
                              {c.predicted_priority}
                            </span>
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold ${statusPill(
                                c.status
                              )}`}
                            >
                              {c.status}
                            </span>
                          </div>
                        </div>

                        {/* 6-Stage Visual Lifecycle Bar */}
                        <div className="pt-2">
                          <div className="grid grid-cols-6 gap-1">
                            {LIFECYCLE_STAGES.map((stage, idx) => (
                              <div key={stage} className="space-y-1">
                                <div
                                  className={`h-2 rounded-full ${
                                    idx <= currentIdx ? "bg-teal-500" : "bg-slate-200"
                                  }`}
                                />
                                <p
                                  className={`text-[10px] text-center truncate ${
                                    idx <= currentIdx
                                      ? "font-semibold text-slate-700"
                                      : "text-slate-400"
                                  }`}
                                >
                                  {stage}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Admin Resolution Note (if added) */}
                        {c.admin_notes && (
                          <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-900">
                            <span className="font-bold">Admin Resolution Note: </span>
                            {c.admin_notes}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB 3: STUDENT PROFILE */}
            {studentTab === "profile" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center space-y-3">
                  <div className="w-20 h-20 rounded-full bg-blue-600 text-white text-2xl font-bold flex items-center justify-center mx-auto">
                    {getInitials(user.name)}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900">{user.name}</h3>
                    <p className="text-xs text-slate-500">{user.branch}</p>
                    <p className="text-xs text-blue-600 font-semibold mt-1">
                      Roll No: {user.rollNumber}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100">
                    <div>
                      <p className="text-lg font-extrabold">{myComplaints.length}</p>
                      <p className="text-[11px] text-slate-500">Total</p>
                    </div>
                    <div>
                      <p className="text-lg font-extrabold text-blue-600">{myPending}</p>
                      <p className="text-[11px] text-slate-500">Active</p>
                    </div>
                    <div>
                      <p className="text-lg font-extrabold text-emerald-600">{myResolved}</p>
                      <p className="text-[11px] text-slate-500">Resolved</p>
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleProfileSave}
                  className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4"
                >
                  <h3 className="font-bold text-slate-900">Edit Student Details</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={profileDraft.name || ""}
                        onChange={(e) =>
                          setProfileDraft({ ...profileDraft, name: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Roll Number
                      </label>
                      <input
                        type="text"
                        value={profileDraft.rollNumber || ""}
                        onChange={(e) =>
                          setProfileDraft({ ...profileDraft, rollNumber: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Branch / Course
                      </label>
                      <input
                        type="text"
                        value={profileDraft.branch || ""}
                        onChange={(e) =>
                          setProfileDraft({ ...profileDraft, branch: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        College Email
                      </label>
                      <input
                        type="email"
                        value={profileDraft.email || ""}
                        onChange={(e) =>
                          setProfileDraft({ ...profileDraft, email: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2 rounded-lg text-sm"
                  >
                    Save Profile
                  </button>
                </form>
              </div>
            )}
          </main>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. ADMIN DASHBOARD (MATCHING CAMPUSAI DESIGN + ALL TABS FUNCTIONAL)
  // =========================================================================
  const pTotal = stats.high + stats.med + stats.low || 1;
  const highPct = (stats.high / pTotal) * 100;
  const medPct = (stats.med / pTotal) * 100;

  const filteredAdminComplaints = complaints.filter((c) => {
    const q = adminSearch.toLowerCase();
    const matchSearch =
      !q ||
      c.text.toLowerCase().includes(q) ||
      c.student_name.toLowerCase().includes(q) ||
      c.roll_number.toLowerCase().includes(q) ||
      c.assigned_department.toLowerCase().includes(q) ||
      c.location.toLowerCase().includes(q) ||
      String(c.id).includes(q);
    const matchStatus = !filterStatus || c.status === filterStatus;
    const matchPriority = !filterPriority || c.predicted_priority === filterPriority;
    const matchDept = !filterDept || c.assigned_department === filterDept;
    return matchSearch && matchStatus && matchPriority && matchDept;
  });

  const pendingRoutingQueue = complaints.filter((c) => c.status === "AI Analyzed");

  const navItems = [
    "Dashboard",
    "Complaints",
    "AI Routing",
    "Departments",
    "Analytics",
    "Settings",
  ];

  return (
    <div className="min-h-screen flex bg-[#F4F6FA] text-slate-800 font-sans">
      {ToastBanner}

      {/* Admin Notes Modal */}
      {noteModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveNote}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4"
          >
            <div>
              <h3 className="font-bold text-lg text-slate-900">
                Resolution Note — Complaint #{noteModal.id}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{noteModal.text}</p>
            </div>
            <textarea
              rows="4"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Write technician assignment, progress update, or final resolution note..."
              className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteModal(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
              >
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dark Navy Sidebar */}
      <aside className="w-60 bg-[#0B1426] text-slate-300 flex flex-col justify-between p-4 shrink-0">
        <div>
          <div className="flex items-center gap-2 px-3 py-4 mb-4">
            <span className="w-3 h-3 rounded-full bg-teal-400" />
            <h1 className="text-xl font-bold text-white tracking-wide">
              Campus<span className="text-teal-400">AI</span>
            </h1>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item}
                onClick={() => setAdminNav(item)}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-medium transition ${
                  adminNav === item
                    ? "bg-blue-600 text-white shadow"
                    : "hover:bg-slate-800 text-slate-300"
                }`}
              >
                <span>{item}</span>
                {item === "AI Routing" && pendingRoutingQueue.length > 0 && (
                  <span className="bg-teal-400 text-slate-900 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {pendingRoutingQueue.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="border-t border-slate-800 pt-4 space-y-2">
          <button
            onClick={() => setAdminNav("Settings")}
            className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <p className="text-xs font-semibold text-white truncate">{user.name}</p>
            <p className="text-[11px] text-slate-400 truncate">{user.title}</p>
          </button>
          <button
            onClick={handleLogout}
            className="w-full text-left px-4 py-2 rounded-lg text-sm text-red-400 hover:bg-slate-800 transition"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <div className="flex-1 flex flex-col overflow-x-hidden">
        {/* Top White Header */}
        <header className="bg-white px-8 py-4 border-b border-slate-200 flex flex-wrap justify-between items-center gap-3">
          <h2 className="text-xl font-bold text-slate-900">
            College Complaint Management Dashboard
          </h2>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              placeholder="Search complaints..."
              className="border border-slate-300 rounded-lg px-4 py-1.5 text-sm w-60 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={fetchComplaints}
              className="text-xs px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 font-medium"
            >
              Refresh
            </button>
            <button
              onClick={() => setAdminNav("Settings")}
              className="flex items-center gap-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 px-2.5 py-1 rounded-full"
            >
              <span className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">
                {getInitials(user.name)}
              </span>
              <span className="hidden sm:inline">Admin</span>
            </button>
          </div>
        </header>

        {!apiOnline && (
          <div className="bg-red-600 text-white text-xs text-center py-2 font-medium">
            Backend offline — Start FastAPI with `uvicorn main:app --reload`.
          </div>
        )}

        <main className="p-8 space-y-6">
          {/* ---------------- VIEW: DASHBOARD ---------------- */}
          {adminNav === "Dashboard" && (
            <>
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 text-center">
                  <p className="text-sm text-slate-500 font-medium">Total Complaints</p>
                  <p className="text-4xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 text-center">
                  <p className="text-sm text-slate-500 font-medium">AI Auto-Routed</p>
                  <p className="text-4xl font-extrabold text-teal-600 mt-1">
                    {stats.autoRoutedPct}%
                  </p>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 text-center">
                  <p className="text-sm text-slate-500 font-medium">Pending Review</p>
                  <p className="text-4xl font-extrabold text-blue-600 mt-1">{stats.pending}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 text-center">
                  <p className="text-sm text-slate-500 font-medium">Resolved</p>
                  <p className="text-4xl font-extrabold text-emerald-600 mt-1">
                    {stats.resolved}
                  </p>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-slate-900 mb-4">Complaints by Department</h3>
                  <div className="space-y-3">
                    {stats.deptCounts.map((d) => (
                      <div key={d.label} className="flex items-center gap-3 text-sm">
                        <span className="w-24 text-right text-slate-600 font-medium">
                          {d.label}
                        </span>
                        <div className="flex-1 bg-slate-100 h-4 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-600 to-teal-400 rounded-full transition-all"
                            style={{
                              width: `${Math.max((d.count / stats.maxDept) * 100, d.count ? 12 : 3)}%`,
                            }}
                          />
                        </div>
                        <span className="w-6 text-xs font-bold text-slate-700">{d.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-slate-900">AI Priority & NLP Insights</h3>
                    <span className="text-xs font-semibold bg-teal-50 text-teal-700 px-3 py-1 rounded-full">
                      ML Accuracy: 92.1%
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-10 py-2">
                    <div
                      className="w-36 h-36 rounded-full flex items-center justify-center"
                      style={{
                        background: `conic-gradient(
                          #2563EB 0% ${highPct}%,
                          #14B8A6 ${highPct}% ${highPct + medPct}%,
                          #7DD3FC ${highPct + medPct}% 100%
                        )`,
                      }}
                    >
                      <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center text-xs font-bold text-slate-600">
                        {stats.total} Total
                      </div>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-[#2563EB]" />
                        <span>High ({stats.high})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-[#14B8A6]" />
                        <span>Medium ({stats.med})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-[#7DD3FC]" />
                        <span>Low ({stats.low})</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Complaints */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-slate-900">Recent Complaints</h3>
                  <button
                    onClick={() => setAdminNav("Complaints")}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    View All & Filters →
                  </button>
                </div>
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b text-slate-500 text-xs uppercase">
                      <th className="py-3 px-2">ID</th>
                      <th className="py-3 px-2">Issue</th>
                      <th className="py-3 px-2">AI Predicted Dept</th>
                      <th className="py-3 px-2">Priority</th>
                      <th className="py-3 px-2">Status</th>
                      <th className="py-3 px-2">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredAdminComplaints.slice(0, 8).map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-3 px-2 font-semibold">#{c.id}</td>
                        <td className="py-3 px-2">
                          <p className="font-medium text-slate-900">{c.text}</p>
                          <p className="text-xs text-slate-400">
                            {c.student_name} ({c.roll_number}) • {c.location}
                          </p>
                        </td>
                        <td className="py-3 px-2">
                          <select
                            value={c.assigned_department}
                            onChange={(e) =>
                              handleAdminUpdate(c, { assigned_department: e.target.value })
                            }
                            className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white"
                          >
                            {DEPARTMENTS.map((d) => (
                              <option key={d} value={d}>
                                {DEPT_SHORT[d] || d}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-2">
                          <select
                            value={c.predicted_priority}
                            onChange={(e) =>
                              handleAdminUpdate(c, { predicted_priority: e.target.value })
                            }
                            className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${priorityPill(
                              c.predicted_priority
                            )}`}
                          >
                            {["High", "Medium", "Low"].map((p) => (
                              <option key={p} value={p} className="text-slate-800 bg-white">
                                {p}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-2">
                          <select
                            value={c.status}
                            onChange={(e) =>
                              handleAdminUpdate(c, { status: e.target.value })
                            }
                            className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${statusPill(
                              c.status
                            )}`}
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s} className="text-slate-800 bg-white">
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-2">
                          <button
                            onClick={() => {
                              setNoteModal(c);
                              setNoteText(c.admin_notes || "");
                            }}
                            className="text-xs font-semibold text-blue-600 hover:underline"
                          >
                            {c.admin_notes ? "Edit Note" : "+ Note"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ---------------- VIEW: ALL COMPLAINTS ---------------- */}
          {adminNav === "Complaints" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-wrap gap-3 items-center justify-between">
                <div className="flex flex-wrap gap-2">
                  <select
                    value={filterDept}
                    onChange={(e) => setFilterDept(e.target.value)}
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white"
                  >
                    <option value="">All Departments</option>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value)}
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white"
                  >
                    <option value="">All Priorities</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white"
                  >
                    <option value="">All Statuses</option>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {(filterDept || filterPriority || filterStatus) && (
                    <button
                      onClick={() => {
                        setFilterDept("");
                        setFilterPriority("");
                        setFilterStatus("");
                      }}
                      className="text-xs text-red-600 font-semibold px-2"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
                <button
                  onClick={handleExportCSV}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-lg"
                >
                  Export CSV ({filteredAdminComplaints.length})
                </button>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b text-slate-500 text-xs uppercase">
                      <th className="py-3 px-2">ID</th>
                      <th className="py-3 px-2">Student & Location</th>
                      <th className="py-3 px-2">Complaint & Notes</th>
                      <th className="py-3 px-2">Department</th>
                      <th className="py-3 px-2">Priority</th>
                      <th className="py-3 px-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredAdminComplaints.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-3 px-2 font-semibold">#{c.id}</td>
                        <td className="py-3 px-2">
                          <p className="font-semibold text-slate-800">{c.student_name}</p>
                          <p className="text-xs text-slate-400">
                            {c.roll_number} • {c.location}
                          </p>
                          <p className="text-[11px] text-slate-400">{formatDate(c.created_at)}</p>
                        </td>
                        <td className="py-3 px-2 max-w-sm">
                          <p className="text-slate-900">{c.text}</p>
                          {c.admin_notes && (
                            <p className="text-xs text-blue-700 bg-blue-50 px-2 py-1 rounded mt-1">
                              Note: {c.admin_notes}
                            </p>
                          )}
                          <button
                            onClick={() => {
                              setNoteModal(c);
                              setNoteText(c.admin_notes || "");
                            }}
                            className="text-[11px] text-blue-600 font-semibold hover:underline mt-1"
                          >
                            {c.admin_notes ? "Edit Admin Note" : "+ Add Admin Note"}
                          </button>
                        </td>
                        <td className="py-3 px-2">
                          <select
                            value={c.assigned_department}
                            onChange={(e) =>
                              handleAdminUpdate(c, { assigned_department: e.target.value })
                            }
                            className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white"
                          >
                            {DEPARTMENTS.map((d) => (
                              <option key={d} value={d}>
                                {DEPT_SHORT[d] || d}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-2">
                          <select
                            value={c.predicted_priority}
                            onChange={(e) =>
                              handleAdminUpdate(c, { predicted_priority: e.target.value })
                            }
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${priorityPill(
                              c.predicted_priority
                            )}`}
                          >
                            {["High", "Medium", "Low"].map((p) => (
                              <option key={p} value={p} className="text-slate-800 bg-white">
                                {p}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-2">
                          <select
                            value={c.status}
                            onChange={(e) => handleAdminUpdate(c, { status: e.target.value })}
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${statusPill(
                              c.status
                            )}`}
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s} className="text-slate-800 bg-white">
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ---------------- VIEW: AI ROUTING (HUMAN-IN-THE-LOOP) ---------------- */}
          {adminNav === "AI Routing" && (
            <div className="space-y-4">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-slate-900">
                  Human-in-the-Loop Verification Queue ({pendingRoutingQueue.length})
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Review newly AI-classified complaints. Approve the suggested route with one click or override before dispatching to departments.
                </p>
              </div>

              {pendingRoutingQueue.length === 0 ? (
                <div className="bg-white p-10 rounded-2xl text-center text-sm text-slate-500 border border-slate-100">
                  All AI-analyzed complaints have been verified!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pendingRoutingQueue.map((c) => (
                    <div
                      key={c.id}
                      className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-3"
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-slate-900">#{c.id}</span>
                        <span
                          className={`px-3 py-0.5 rounded-full text-xs font-semibold ${priorityPill(
                            c.predicted_priority
                          )}`}
                        >
                          AI Priority: {c.predicted_priority}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-800">{c.text}</p>
                      <p className="text-xs text-slate-500">
                        {c.student_name} • {c.location}
                      </p>
                      <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-2">
                        <p>
                          <strong>AI Suggested Category:</strong> {c.predicted_category}
                        </p>
                        <div className="flex items-center gap-2">
                          <strong>Route To:</strong>
                          <select
                            value={c.assigned_department}
                            onChange={(e) =>
                              handleAdminUpdate(c, { assigned_department: e.target.value })
                            }
                            className="border rounded px-2 py-1 bg-white flex-1"
                          >
                            {DEPARTMENTS.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAdminUpdate(c, { status: "Admin Verified" })}
                          className="flex-1 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold py-2 rounded-lg"
                        >
                          Approve & Verify
                        </button>
                        <button
                          onClick={() => handleAdminUpdate(c, { status: "Routed" })}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2 rounded-lg"
                        >
                          Dispatch to Dept
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ---------------- VIEW: DEPARTMENTS ---------------- */}
          {adminNav === "Departments" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {stats.deptCounts.map((d) => {
                const resPct = d.count ? Math.round((d.resolved / d.count) * 100) : 0;
                return (
                  <div
                    key={d.full}
                    className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-slate-900">{d.label}</h3>
                        <p className="text-xs text-slate-400">{d.full}</p>
                      </div>
                      <span className="text-2xl font-extrabold text-blue-600">{d.count}</span>
                    </div>
                    <div className="grid grid-cols-3 text-center text-xs bg-slate-50 p-2.5 rounded-xl">
                      <div>
                        <p className="font-bold text-red-600">{d.high}</p>
                        <p className="text-slate-500">High</p>
                      </div>
                      <div>
                        <p className="font-bold text-amber-600">{d.pending}</p>
                        <p className="text-slate-500">Active</p>
                      </div>
                      <div>
                        <p className="font-bold text-emerald-600">{d.resolved}</p>
                        <p className="text-slate-500">Resolved</p>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Resolution Rate</span>
                        <span className="font-semibold">{resPct}%</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-teal-500 rounded-full"
                          style={{ width: `${resPct}%` }}
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setFilterDept(d.full);
                        setAdminNav("Complaints");
                      }}
                      className="w-full text-xs font-semibold text-blue-600 border border-blue-200 hover:bg-blue-50 py-2 rounded-lg"
                    >
                      View Department Tickets →
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* ---------------- VIEW: ANALYTICS ---------------- */}
          {adminNav === "Analytics" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
                <h3 className="font-bold text-slate-900">Lifecycle Stage Funnel</h3>
                {stats.statusCounts.map((s) => (
                  <div key={s.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span>{s.label}</span>
                      <span>{s.count}</span>
                    </div>
                    <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{
                          width: `${stats.total ? (s.count / stats.total) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
                <h3 className="font-bold text-slate-900">ML Model Benchmark (TF-IDF + NLP)</h3>
                <div className="space-y-3 text-sm">
                  {[
                    { name: "Linear SVM (Active)", acc: "92.1%", f1: "0.92", active: true },
                    { name: "Logistic Regression", acc: "89.4%", f1: "0.89", active: false },
                    { name: "Multinomial Naive Bayes", acc: "86.2%", f1: "0.85", active: false },
                  ].map((m) => (
                    <div
                      key={m.name}
                      className={`p-3 rounded-xl border flex justify-between items-center ${
                        m.active
                          ? "bg-teal-50 border-teal-200 font-semibold text-teal-900"
                          : "border-slate-100 text-slate-600"
                      }`}
                    >
                      <span>{m.name}</span>
                      <span>
                        Acc: {m.acc} | F1: {m.f1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ---------------- VIEW: ADMIN PROFILE & SETTINGS ---------------- */}
          {adminNav === "Settings" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center space-y-3">
                <div className="w-20 h-20 rounded-full bg-blue-600 text-white text-2xl font-bold flex items-center justify-center mx-auto">
                  {getInitials(user.name)}
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{user.name}</h3>
                  <p className="text-xs text-slate-500">{user.title}</p>
                  <p className="text-xs text-blue-600 mt-1">{user.email}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Backend API</span>
                    <span
                      className={`font-semibold ${
                        apiOnline ? "text-emerald-600" : "text-red-600"
                      }`}
                    >
                      {apiOnline ? "Connected" : "Offline"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Auth Status</span>
                    <span className="font-semibold text-teal-600">X-Admin-Key Active</span>
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleProfileSave}
                className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4"
              >
                <h3 className="font-bold text-slate-900">Admin Profile & Security Settings</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Admin Name
                    </label>
                    <input
                      type="text"
                      value={profileDraft.name || ""}
                      onChange={(e) =>
                        setProfileDraft({ ...profileDraft, name: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Designation / Role
                    </label>
                    <input
                      type="text"
                      value={profileDraft.title || ""}
                      onChange={(e) =>
                        setProfileDraft({ ...profileDraft, title: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Admin Email
                    </label>
                    <input
                      type="email"
                      value={profileDraft.email || ""}
                      onChange={(e) =>
                        setProfileDraft({ ...profileDraft, email: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      API Key (`X-Admin-Key`)
                    </label>
                    <input
                      type="password"
                      value={profileDraft.adminKey || ""}
                      onChange={(e) =>
                        setProfileDraft({ ...profileDraft, adminKey: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2 rounded-lg text-sm"
                >
                  Save Changes
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}