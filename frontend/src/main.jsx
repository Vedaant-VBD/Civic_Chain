import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  AlertTriangle,
  Bot,
  Brain,
  Building2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Coins,
  Cpu,
  FileCheck2,
  Gauge,
  ImagePlus,
  Leaf,
  ListChecks,
  LoaderCircle,
  LocateFixed,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Recycle,
  Search,
  ShieldCheck,
  Sparkles,
  TrafficCone,
  TrendingUp,
  Upload,
  UserCircle,
  UserPlus,
  Wallet,
  Waves,
  X,
  Zap
} from "lucide-react";
import { evaluateReport, evaluateResolution } from "./lib/verification.js";
import "./styles.css";

const categories = [
  { id: "garbage", label: "Garbage", icon: Recycle, reward: 18, color: "#188a55" },
  { id: "pothole", label: "Pothole", icon: TrafficCone, reward: 24, color: "#b45309" },
  { id: "traffic", label: "Traffic Violation", icon: ShieldCheck, reward: 30, color: "#b91c1c" },
  { id: "streetlight", label: "Streetlight", icon: AlertTriangle, reward: 14, color: "#5b4b8a" },
  { id: "water", label: "Water Leakage", icon: Waves, reward: 22, color: "#0e7490" },
  { id: "pollution", label: "Pollution", icon: Leaf, reward: 26, color: "#047857" }
];

const seedReports = [
  {
    id: "CC-2041",
    title: "Large pothole near metro gate",
    category: "pothole",
    city: "Delhi",
    ward: "Ward 11",
    location: "Rajiv Chowk Metro Gate 4",
    latitude: 28.6315,
    longitude: 77.2167,
    severity: "High",
    status: "Assigned",
    confidence: 94,
    reward: 34,
    reporter: "Aarav",
    reporterEmail: "demo@civicchain.local",
    assignedTo: "PWD Central Zone",
    time: "12 min ago",
    image: "https://images.unsplash.com/photo-1523419409543-a5e549c1faa8?auto=format&fit=crop&w=900&q=80",
    agentTrail: [
      { agent: "CitizenAssistantAgent", reason: "Report has all required information. No citizen intervention needed.", confidence: 96, timestamp: new Date(Date.now() - 720000).toISOString() },
      { agent: "VerificationAgent", reason: "Report contains valid civic evidence, image proof, and matching category description.", confidence: 94, thinking: ["Analyzing report: \"Large pothole near metro gate\"", "Category selected: pothole, detected: pothole (score 2)", "Image evidence: present", "Decision: APPROVE (confidence 94%)"], timestamp: new Date(Date.now() - 718000).toISOString() },
      { agent: "RoutingAgent", reason: "Routed to PWD Central Zone based on category pothole and location analysis.", confidence: 95, timestamp: new Date(Date.now() - 716000).toISOString() }
    ]
  },
  {
    id: "CC-2042",
    title: "Garbage pile outside market lane",
    category: "garbage",
    city: "Delhi",
    ward: "Ward 09",
    location: "Lajpat Nagar Central Market",
    latitude: 28.5662,
    longitude: 77.243,
    severity: "Medium",
    status: "Verified",
    confidence: 91,
    reward: 22,
    reporter: "Naina",
    reporterEmail: "naina@example.com",
    assignedTo: "Sanitation North",
    time: "28 min ago",
    image: "https://images.unsplash.com/photo-1604187351574-c75ca79f5807?auto=format&fit=crop&w=900&q=80",
    agentTrail: [
      { agent: "VerificationAgent", reason: "Report contains valid civic evidence, image proof, and matching category description.", confidence: 91, timestamp: new Date(Date.now() - 1680000).toISOString() },
      { agent: "RoutingAgent", reason: "Routed to Sanitation North Zone based on garbage category.", confidence: 93, timestamp: new Date(Date.now() - 1678000).toISOString() }
    ]
  },
  {
    id: "CC-2044",
    title: "Water leakage on service road",
    category: "water",
    city: "Bengaluru",
    ward: "Ward 18",
    location: "Indiranagar 12th Main",
    latitude: 12.9716,
    longitude: 77.6413,
    severity: "Medium",
    status: "Resolved",
    confidence: 96,
    reward: 35,
    reporter: "Meera",
    reporterEmail: "meera@example.com",
    assignedTo: "Water Board East",
    time: "1 hr ago",
    image: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=900&q=80",
    resolution: {
      image: "https://images.unsplash.com/photo-1584467541268-b040f83be3fd?auto=format&fit=crop&w=900&q=80",
      note: "Leak repaired and road cleaned",
      verifiedAt: "Today"
    },
    agentTrail: [
      { agent: "VerificationAgent", reason: "Report contains valid civic evidence.", confidence: 96, timestamp: new Date(Date.now() - 3600000).toISOString() },
      { agent: "RoutingAgent", reason: "Routed to Water Board East Zone.", confidence: 94, timestamp: new Date(Date.now() - 3598000).toISOString() },
      { agent: "ResolutionAgent", reason: "Completion evidence matches the original issue — location, category, and resolution description all verified.", confidence: 90, timestamp: new Date(Date.now() - 1800000).toISOString() }
    ]
  }
];

const statusMeta = {
  Pending: { color: "#b45309", label: "Pending" },
  Verified: { color: "#1d4ed8", label: "Verified" },
  Assigned: { color: "#0f766e", label: "Assigned" },
  "In Progress": { color: "#6d5f20", label: "In progress" },
  "Needs Review": { color: "#7c3aed", label: "Needs review" },
  Resolved: { color: "#15803d", label: "Resolved" },
  Declined: { color: "#b91c1c", label: "Declined" }
};

const agentMeta = {
  VerificationAgent:      { icon: ShieldCheck, label: "Verification Agent",    color: "#1d4ed8" },
  CitizenAssistantAgent:  { icon: UserCircle,  label: "Citizen Assistant",     color: "#7c3aed" },
  RoutingAgent:           { icon: MapPin,       label: "Routing Agent",         color: "#0f766e" },
  FollowUpAgent:          { icon: Activity,     label: "Follow-Up Agent",       color: "#b45309" },
  ResolutionAgent:        { icon: CheckCircle2, label: "Resolution Agent",      color: "#15803d" },
  AdminInsightsAgent:     { icon: Brain,        label: "Admin Insights Agent",  color: "#6d28d9" },
  Orchestrator:           { icon: Cpu,          label: "Orchestrator",          color: "#475569" }
};

function useLocalReports() {
  const [reports, setReports] = useState(() => {
    const saved = localStorage.getItem("civicchain-reports");
    return saved ? JSON.parse(saved) : seedReports;
  });

  const saveReports = (next) => {
    setReports(next);
    localStorage.setItem("civicchain-reports", JSON.stringify(next));
  };

  return [reports, saveReports];
}

function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [credentials, setCredentials] = useState({ name: "", email: "", password: "" });
  const [isGoogleReady, setIsGoogleReady] = useState(false);
  const [reports, setReports] = useLocalReports();
  const [activeView, setActiveView] = useState("dashboard");
  const [selectedReport, setSelectedReport] = useState(reports[0]);
  const [showReportForm, setShowReportForm] = useState(false);
  const [city, setCity] = useState("Delhi");
  const [search, setSearch] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [agentProcessing, setAgentProcessing] = useState(false);
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim().replace(/^['"]|['"]$/g, "");

  const fetchJson = async (url, options = {}) => {
    const response = await fetch(url, {
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || response.statusText || "Request failed.");
    }
    if (response.status === 204) return {};
    return response.json().catch(() => ({}));
  };

  useEffect(() => {
    const checkSession = async () => {
      try {
        const data = await fetchJson("/api/auth/me");
        setUser(data.user);
        setActiveView(data.user.role === "user" ? "dashboard" : "operations");
      } catch {
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    };
    checkSession();
  }, []);

  useEffect(() => {
    if (!googleClientId) return;
    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      setIsGoogleReady(Boolean(window.google?.accounts?.id));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => setIsGoogleReady(true);
    document.body.appendChild(script);
    return () => document.body.removeChild(script);
  }, [googleClientId]);

  const handleGoogleLogin = async (idToken) => {
    try {
      const data = await fetchJson("/api/auth/google", { method: "POST", body: JSON.stringify({ idToken }) });
      setUser(data.user);
      setActiveView("dashboard");
      setAuthError("");
    } catch (error) {
      setAuthError(error.message);
    }
  };

  useEffect(() => {
    if (!googleClientId || !isGoogleReady || !window.google?.accounts?.id) return;
    const buttonHost = document.getElementById("google-signin-button");
    if (!buttonHost) return;

    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: async (credentialResponse) => {
        if (!credentialResponse?.credential) {
          setAuthError("Google login failed.");
          return;
        }
        await handleGoogleLogin(credentialResponse.credential);
      }
    });
    buttonHost.innerHTML = "";
    window.google.accounts.id.renderButton(buttonHost, { theme: "outline", size: "large", width: 280 });
  }, [googleClientId, isGoogleReady, authMode]);

  const handleLogin = async () => {
    try {
      const data = await fetchJson("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: credentials.email, password: credentials.password })
      });
      setUser(data.user);
      setActiveView(data.user.role === "user" ? "dashboard" : "operations");
      setAuthError("");
    } catch (error) {
      setAuthError(error.message);
    }
  };

  const handleSignup = async () => {
    try {
      const data = await fetchJson("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name: credentials.name, email: credentials.email, password: credentials.password })
      });
      setUser(data.user);
      setActiveView("dashboard");
      setAuthError("");
    } catch (error) {
      setAuthError(error.message);
    }
  };

  const handleLogout = async () => {
    try {
      await fetchJson("/api/auth/logout", { method: "POST" });
    } catch {
      // Local UI should still clear when a stale session is gone.
    }
    setUser(null);
    setAuthMode("login");
    setCredentials({ name: "", email: "", password: "" });
    setActiveView("dashboard");
  };

  const allowedViews = user?.role === "user"
    ? ["dashboard", "myIssues", "wallet", "authorityRequest"]
    : ["operations", "wallet", "aiInsights", ...(user?.role === "admin" ? ["authorities"] : [])];

  useEffect(() => {
    if (!user || allowedViews.includes(activeView)) return;
    setActiveView(user.role === "user" ? "dashboard" : "operations");
  }, [user, activeView, allowedViews]);

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const matchesCity = city === "All Cities" || report.city === city;
      const query = `${report.title} ${report.location} ${report.category} ${report.ward}`.toLowerCase();
      return matchesCity && query.includes(search.toLowerCase());
    });
  }, [reports, city, search]);

  const myReports = useMemo(() => {
    if (!user) return [];
    return reports.filter((report) => report.reporterEmail === user.email || report.reporter === user.name);
  }, [reports, user]);

  const stats = useMemo(() => {
    const active = reports.filter((r) => !["Resolved", "Declined"].includes(r.status));
    const resolved = reports.filter((r) => r.status === "Resolved");
    const verified = reports.filter((r) => ["Verified", "Assigned", "In Progress", "Resolved"].includes(r.status));
    return {
      total: reports.length,
      active: active.length,
      verified: verified.length,
      resolved: resolved.length,
      rewards: verified.reduce((sum, r) => sum + r.reward, 0),
      avgConfidence: reports.length ? Math.round(reports.reduce((sum, r) => sum + r.confidence, 0) / reports.length) : 0
    };
  }, [reports]);

  const submitReport = async (payload) => {
    const category = categories.find((item) => item.id === payload.category);
    setAgentProcessing(true);
    setFeedbackMessage("🤖 AI Agents are processing your report...");

    const reportId = `CC-${Math.floor(3000 + Math.random() * 5999)}`;

    // Try the agentic pipeline first
    let agentResult = null;
    try {
      agentResult = await fetchJson("/api/agent/process-report", {
        method: "POST",
        body: JSON.stringify({ ...payload, id: reportId })
      });
    } catch {
      // Fallback to legacy verification if agentic endpoint unavailable
    }

    let evaluation;
    if (agentResult) {
      evaluation = agentResult;
    } else {
      evaluation = await evaluateReport(payload);
    }

    const newReport = {
      id: reportId,
      title: payload.title || `${category.label} reported`,
      category: payload.category,
      city: payload.city,
      ward: payload.ward,
      location: payload.location,
      latitude: payload.latitude || null,
      longitude: payload.longitude || null,
      severity: payload.severity,
      status: evaluation.status,
      confidence: evaluation.confidence,
      reward: evaluation.reward,
      reporter: user?.name || "Citizen",
      reporterEmail: user?.email || "",
      assignedTo: evaluation.assignedTo || (evaluation.approved ? "Awaiting admin assignment" : "Not assigned"),
      time: "just now",
      image: payload.image || "https://images.unsplash.com/photo-1569323111950-42fe84f6f103?auto=format&fit=crop&w=900&q=80",
      createdAt: Date.now(),
      verificationReason: evaluation.reason,
      agentTrail: evaluation.agentTrail || [],
      citizenAssistance: evaluation.citizenAssistance || null,
      routing: evaluation.routing || null,
      predictedCategory: evaluation.predictedCategory
    };

    const next = [newReport, ...reports];
    setReports(next);
    setSelectedReport(newReport);
    setShowReportForm(false);
    setActiveView("myIssues");
    setAgentProcessing(false);

    if (evaluation.approved) {
      const agentCount = (evaluation.agentTrail || []).length;
      setFeedbackMessage(`✅ ${agentCount} AI Agents verified and routed your report. Assigned to: ${newReport.assignedTo}`);
    } else {
      setFeedbackMessage(`❌ AI Agent: ${evaluation.reason}`);
    }
  };

  const updateReport = (id, patch) => {
    const next = reports.map((report) => (report.id === id ? { ...report, ...patch } : report));
    setReports(next);
    setSelectedReport(next.find((report) => report.id === id) || selectedReport);
  };

  const completeReport = async (report, completion) => {
    // Try agentic resolution first
    let result;
    try {
      const agentResult = await fetchJson("/api/agent/process-report", {
        method: "POST",
        body: JSON.stringify({ type: "resolution", original: report, completion })
      });
      if (agentResult.status) {
        result = agentResult;
      }
    } catch {
      // ignore
    }

    if (!result) {
      result = await evaluateResolution(report, completion);
    }

    const existingTrail = report.agentTrail || [];
    const resolutionEntry = {
      agent: "ResolutionAgent",
      reason: result.reason,
      confidence: result.confidence,
      timestamp: new Date().toISOString()
    };

    updateReport(report.id, {
      status: result.status,
      confidence: result.confidence,
      resolution: { ...completion, verifiedAt: "just now", reason: result.reason },
      agentTrail: [...existingTrail, resolutionEntry]
    });
    setFeedbackMessage(result.approved ? `🤖 Resolution Agent verified ${report.id}. Issue marked resolved.` : `❌ Resolution Agent: ${result.reason}`);
  };

  if (authLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-card">
          <LoaderCircle size={28} />
          <p>Checking authentication...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        authMode={authMode}
        setAuthMode={setAuthMode}
        authError={authError}
        credentials={credentials}
        setCredentials={setCredentials}
        onLogin={handleLogin}
        onSignup={handleSignup}
        onGoogleSignIn={() => window.google?.accounts?.id.prompt()}
        googleClientId={googleClientId}
        isGoogleReady={isGoogleReady}
      />
    );
  }

  return (
    <div className="app-shell">
      <Sidebar activeView={activeView} setActiveView={setActiveView} role={user.role} />
      <main className="main-panel">
        <Topbar
          city={city}
          setCity={setCity}
          search={search}
          setSearch={setSearch}
          onReport={() => setShowReportForm(true)}
          onLogout={handleLogout}
          user={user}
        />
        {feedbackMessage && <div className="feedback-banner">{feedbackMessage}</div>}
        {agentProcessing && <AgentProcessingBanner />}
        {activeView === "dashboard" && (
          <CitizenDashboard
            reports={filteredReports}
            stats={stats}
            selectedReport={selectedReport}
            setSelectedReport={setSelectedReport}
            onReport={() => setShowReportForm(true)}
          />
        )}
        {activeView === "myIssues" && (
          <MyIssues reports={myReports} setSelectedReport={setSelectedReport} onReport={() => setShowReportForm(true)} selectedReport={selectedReport} />
        )}
        {activeView === "authorityRequest" && <AuthorityRequest user={user} />}
        {activeView === "operations" && (
          <OperationsView
            role={user.role}
            reports={filteredReports}
            stats={stats}
            updateReport={updateReport}
            completeReport={completeReport}
            setSelectedReport={setSelectedReport}
          />
        )}
        {activeView === "authorities" && <AuthorityAdmin fetchJson={fetchJson} />}
        {activeView === "wallet" && <WalletView reports={user.role === "user" ? myReports : reports} stats={stats} />}
        {activeView === "aiInsights" && <AIInsightsDashboard reports={reports} fetchJson={fetchJson} />}
      </main>
      {showReportForm && <ReportModal onClose={() => setShowReportForm(false)} onSubmit={submitReport} city={city} />}
    </div>
  );
}

function AuthScreen({ authMode, setAuthMode, authError, credentials, setCredentials, onLogin, onSignup, onGoogleSignIn, googleClientId, isGoogleReady }) {
  return (
    <div className="auth-shell">
      <div className="auth-panel">
        <div className="auth-brand">
          <div className="brand-mark"><Leaf size={21} /></div>
          <div>
            <strong>CivicChain</strong>
            <span>Agentic AI civic reporting</span>
          </div>
        </div>
        <div className="auth-header">
          <h1>{authMode === "login" ? "Sign in" : "Create citizen account"}</h1>
          <p>{authMode === "login" ? "Citizens, authorities, and the admin use the same login." : "New public signups are always citizen accounts. Authorities are added by the admin."}</p>
        </div>
        {authError && <div className="alert-box">{authError}</div>}
        <form
          className="auth-form"
          onSubmit={(event) => {
            event.preventDefault();
            authMode === "login" ? onLogin() : onSignup();
          }}
        >
          {authMode === "signup" && (
            <label>
              Full name
              <input value={credentials.name} onChange={(event) => setCredentials({ ...credentials, name: event.target.value })} placeholder="Enter your full name" />
            </label>
          )}
          <label>
            Email address
            <input type="email" value={credentials.email} onChange={(event) => setCredentials({ ...credentials, email: event.target.value })} placeholder="name@example.com" />
          </label>
          <label>
            Password
            <input type="password" value={credentials.password} onChange={(event) => setCredentials({ ...credentials, password: event.target.value })} placeholder="At least 8 characters" />
          </label>
          <button type="submit" className="primary-btn large">{authMode === "login" ? "Sign in" : "Create citizen account"}</button>
        </form>
        <div className="auth-footer">
          <span>{authMode === "login" ? "New to CivicChain?" : "Already registered?"}</span>
          <button type="button" className="link-btn" onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}>
            {authMode === "login" ? "Create citizen account" : "Sign in"}
          </button>
        </div>
        {googleClientId ? (
          <div className="google-signin">
            <div id="google-signin-button" />
            <button type="button" className="ghost-btn" onClick={onGoogleSignIn} disabled={!isGoogleReady}>
              {isGoogleReady ? "Continue with Google" : "Loading Google sign-in..."}
            </button>
          </div>
        ) : (
          <div className="google-notice">Google sign-in is available after setting VITE_GOOGLE_CLIENT_ID.</div>
        )}
      </div>
    </div>
  );
}

function Sidebar({ activeView, setActiveView, role }) {
  const nav = [
    { id: "dashboard", label: "Report", icon: Camera, roles: ["user"] },
    { id: "myIssues", label: "My Issues", icon: ListChecks, roles: ["user"] },
    { id: "authorityRequest", label: "Become Authority", icon: Building2, roles: ["user"] },
    { id: "operations", label: role === "admin" ? "Admin Queue" : "Authority Queue", icon: ClipboardCheck, roles: ["admin", "authority"] },
    { id: "aiInsights", label: "AI Insights", icon: Brain, roles: ["admin", "authority"] },
    { id: "authorities", label: "Authorities", icon: UserPlus, roles: ["admin"] },
    { id: "wallet", label: "Wallet", icon: Wallet, roles: ["user", "admin", "authority"] }
  ].filter((item) => item.roles.includes(role));

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><Leaf size={21} /></div>
        <div>
          <strong>CivicChain</strong>
          <span>Agentic AI platform</span>
        </div>
      </div>
      <nav className="nav-list">
        {nav.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} className={activeView === item.id ? "active" : ""} onClick={() => setActiveView(item.id)}>
              <Icon size={18} />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="side-card agent-side-card">
        <div className="agent-badge-inline"><Bot size={16} /> <strong>Agentic AI</strong></div>
        <p>6 autonomous AI agents verify, route, monitor, and resolve civic issues.</p>
      </div>
    </aside>
  );
}

function Topbar({ city, setCity, search, setSearch, onReport, onLogout, user }) {
  return (
    <header className="topbar">
      <button className="mobile-menu"><Menu size={20} /></button>
      <div className="search-box">
        <Search size={18} />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search issue, area, ward..." />
      </div>
      <label className="select-pill">
        <MapPin size={17} />
        <select value={city} onChange={(e) => setCity(e.target.value)}>
          <option>Delhi</option>
          <option>Mumbai</option>
          <option>Bengaluru</option>
          <option>All Cities</option>
        </select>
        <ChevronDown size={16} />
      </label>
      <div className="topbar-user">
        {user.profileImage ? <img src={user.profileImage} alt="" /> : <UserCircle size={20} />}
        <span>{user.name}</span>
        <small>{user.role}</small>
      </div>
      {user.role === "user" && <button className="primary-btn" onClick={onReport}><Camera size={18} /> New Issue</button>}
      <button className="ghost-btn icon-text" onClick={onLogout}><LogOut size={18} /> Logout</button>
    </header>
  );
}

/* ───────── Agent Processing Banner ───────── */
function AgentProcessingBanner() {
  return (
    <div className="agent-processing-banner">
      <div className="agent-pulse" />
      <Bot size={20} />
      <span>AI Agents are autonomously analyzing your report...</span>
      <div className="agent-dots">
        <span className="dot dot-1" />
        <span className="dot dot-2" />
        <span className="dot dot-3" />
      </div>
    </div>
  );
}

/* ───────── Agent Activity Panel ───────── */
function AgentActivityPanel({ trail }) {
  if (!trail || trail.length === 0) return null;

  return (
    <div className="agent-activity-panel">
      <div className="agent-panel-header">
        <Bot size={18} />
        <strong>AI Agent Activity</strong>
        <span className="agent-count-badge">{trail.length} agents</span>
      </div>
      <div className="agent-trail">
        {trail.map((entry, idx) => {
          const meta = agentMeta[entry.agent] || agentMeta.Orchestrator;
          const Icon = meta.icon;
          const timeStr = entry.timestamp ? new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "";
          return (
            <div key={idx} className="agent-trail-item" style={{ "--agent-color": meta.color }}>
              <div className="agent-trail-line" />
              <div className="agent-trail-dot"><Icon size={14} /></div>
              <div className="agent-trail-content">
                <div className="agent-trail-header">
                  <strong>{meta.label}</strong>
                  {entry.confidence && <span className="agent-confidence">{entry.confidence}%</span>}
                  {timeStr && <span className="agent-time">{timeStr}</span>}
                </div>
                <p>{entry.reason}</p>
                {entry.thinking && entry.thinking.length > 0 && (
                  <details className="agent-thinking">
                    <summary><Sparkles size={12} /> Agent reasoning</summary>
                    <ul>
                      {entry.thinking.map((t, i) => <li key={i}>{t}</li>)}
                    </ul>
                  </details>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CitizenDashboard({ reports, stats, selectedReport, setSelectedReport, onReport }) {
  return (
    <section className="screen-grid">
      <div className="work-header">
        <div>
          <span className="eyebrow"><Bot size={14} /> Agentic AI citizen desk</span>
          <h1>Submit a civic issue — AI agents will verify, route, and track it.</h1>
        </div>
        <button className="primary-btn large" onClick={onReport}><ImagePlus size={19} /> Upload issue</button>
      </div>
      <div className="metric-row">
        <MetricCard icon={ClipboardCheck} label="Total reports" value={stats.total} />
        <MetricCard icon={Gauge} label="AI confidence" value={`${stats.avgConfidence}%`} />
        <MetricCard icon={CheckCircle2} label="Resolved" value={stats.resolved} />
        <MetricCard icon={Coins} label="Coins issued" value={stats.rewards} />
      </div>
      <CategoryStrip />
      <div className="content-layout">
        <CityMap reports={reports} selectedReport={selectedReport} setSelectedReport={setSelectedReport} />
        <ReportDetails report={selectedReport || reports[0]} />
      </div>
      <ReportFeed reports={reports} setSelectedReport={setSelectedReport} />
    </section>
  );
}

function MyIssues({ reports, setSelectedReport, onReport, selectedReport }) {
  return (
    <section className="screen-grid">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Citizen tracking</span>
          <h1>Listed issues</h1>
        </div>
        <button className="primary-btn" onClick={onReport}><Plus size={18} /> Add issue</button>
      </div>
      {reports.length === 0 ? (
        <div className="empty-state">
          <FileCheck2 size={34} />
          <h2>No reports yet</h2>
          <p>Your uploaded issues will appear here with AI agent decisions, assignment, progress, and before/after proof.</p>
        </div>
      ) : (
        <>
          <div className="issue-table">
            {reports.map((report) => (
              <IssueRow key={report.id} report={report} onClick={() => setSelectedReport(report)} showResolution />
            ))}
          </div>
          {selectedReport && selectedReport.agentTrail && selectedReport.agentTrail.length > 0 && (
            <AgentActivityPanel trail={selectedReport.agentTrail} />
          )}
        </>
      )}
    </section>
  );
}

function AuthorityRequest({ user }) {
  const [sent, setSent] = useState(false);
  return (
    <section className="request-panel">
      <span className="eyebrow">Concerned authority request</span>
      <h1>Want to resolve issues for your ward, department, sector, or society?</h1>
      <p>Send this request to the CivicChain admin team. Once verified, the admin will create an authority login for your jurisdiction.</p>
      <div className="request-summary">
        <span>Name</span><strong>{user.name}</strong>
        <span>Email</span><strong>{user.email}</strong>
        <span>Next step</span><strong>Mail the admin with ID proof and jurisdiction details.</strong>
      </div>
      <button className="primary-btn" onClick={() => setSent(true)}><Building2 size={18} /> {sent ? "Request noted" : "Register interest"}</button>
    </section>
  );
}

function OperationsView({ role, reports, stats, updateReport, completeReport, setSelectedReport }) {
  const [resolutionTarget, setResolutionTarget] = useState(null);
  const actionable = reports.filter((report) => !["Resolved", "Declined"].includes(report.status));

  return (
    <section className="admin-screen">
      <div className="section-heading">
        <div>
          <span className="eyebrow"><Bot size={14} /> {role === "admin" ? "Admin control" : "Authority workbench"}</span>
          <h1>{role === "admin" ? "Assign and monitor verified issues" : "Update assigned civic work"}</h1>
        </div>
      </div>
      <div className="metric-row">
        <MetricCard icon={AlertTriangle} label="Open cases" value={actionable.length} />
        <MetricCard icon={CheckCircle2} label="Resolved" value={stats.resolved} />
        <MetricCard icon={Gauge} label="AI confidence" value={`${stats.avgConfidence}%`} />
        <MetricCard icon={Coins} label="Rewards issued" value={stats.rewards} />
      </div>
      <div className="queue-panel">
        <div className="section-heading compact">
          <div>
            <span className="eyebrow">Issue queue</span>
            <h2>Reports needing action</h2>
          </div>
        </div>
        <div className="queue-list">
          {reports.map((report) => (
            <IssueRow
              key={report.id}
              report={report}
              onClick={() => setSelectedReport(report)}
              adminControls={role === "admin"}
              onStatus={(status) => updateReport(report.id, { status })}
              onAssignee={(assignedTo) => updateReport(report.id, { assignedTo })}
              onResolve={() => setResolutionTarget(report)}
            />
          ))}
        </div>
      </div>
      {resolutionTarget && (
        <ResolutionModal
          report={resolutionTarget}
          onClose={() => setResolutionTarget(null)}
          onSubmit={async (completion) => {
            await completeReport(resolutionTarget, completion);
            setResolutionTarget(null);
          }}
        />
      )}
    </section>
  );
}

function AuthorityAdmin({ fetchJson }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", authorityType: "government", jurisdiction: "" });
  const [message, setMessage] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    try {
      const data = await fetchJson("/api/auth/authorities", { method: "POST", body: JSON.stringify(form) });
      setMessage(`${data.authority.name} can now log in as a concerned authority.`);
      setForm({ name: "", email: "", password: "", authorityType: "government", jurisdiction: "" });
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <section className="request-panel">
      <span className="eyebrow">Admin only</span>
      <h1>Add a concerned authority</h1>
      <p>Create logins for government employees, RWA offices, or verified local bodies. Public users cannot create these accounts.</p>
      {message && <div className="feedback-banner">{message}</div>}
      <form className="authority-form" onSubmit={submit}>
        <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="PWD Central Zone" /></label>
        <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="authority@example.com" /></label>
        <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" /></label>
        <label>Type<select value={form.authorityType} onChange={(e) => setForm({ ...form, authorityType: e.target.value })}><option value="government">Government</option><option value="rwa">RWA</option><option value="other">Other</option></select></label>
        <label className="wide">Jurisdiction<input value={form.jurisdiction} onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })} placeholder="Ward, sector, society, or department" /></label>
        <button className="primary-btn" type="submit"><UserPlus size={18} /> Create authority</button>
      </form>
    </section>
  );
}

/* ───────── AI Insights Dashboard ───────── */
function AIInsightsDashboard({ reports, fetchJson }) {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);

  const runInsights = async () => {
    setLoading(true);
    try {
      const result = await fetchJson("/api/agent/insights", {
        method: "POST",
        body: JSON.stringify({ reports })
      });
      setInsights(result);
    } catch {
      // Fallback: compute locally
      const catCounts = {};
      const statusCounts = {};
      let resolved = 0;
      let totalConf = 0;
      const locMap = {};
      for (const r of reports) {
        catCounts[r.category] = (catCounts[r.category] || 0) + 1;
        statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
        if (r.status === "Resolved") resolved++;
        totalConf += r.confidence || 0;
        locMap[r.location] = (locMap[r.location] || 0) + 1;
      }
      const hotspots = Object.entries(locMap).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([location, count]) => ({ location, count }));
      setInsights({
        totalReports: reports.length,
        categoryDistribution: catCounts,
        statusDistribution: statusCounts,
        resolutionRate: reports.length ? Math.round((resolved / reports.length) * 100) : 0,
        avgConfidence: reports.length ? Math.round(totalConf / reports.length) : 0,
        hotspots,
        recommendations: [],
        thinking: ["Computed locally (backend unavailable)"]
      });
    }
    setLoading(false);
  };

  useEffect(() => { runInsights(); }, [reports.length]);

  if (loading) {
    return (
      <section className="screen-grid">
        <div className="agent-processing-banner">
          <Brain size={20} />
          <span>Admin Insights Agent is analyzing all reports...</span>
          <div className="agent-dots"><span className="dot dot-1" /><span className="dot dot-2" /><span className="dot dot-3" /></div>
        </div>
      </section>
    );
  }

  if (!insights) return null;

  return (
    <section className="screen-grid">
      <div className="work-header">
        <div>
          <span className="eyebrow"><Brain size={14} /> Admin Insights Agent</span>
          <h1>City-level AI intelligence & analytics</h1>
        </div>
        <button className="primary-btn" onClick={runInsights}><Zap size={18} /> Refresh insights</button>
      </div>

      <div className="metric-row">
        <MetricCard icon={ClipboardCheck} label="Total reports" value={insights.totalReports} />
        <MetricCard icon={TrendingUp} label="Resolution rate" value={`${insights.resolutionRate}%`} />
        <MetricCard icon={Gauge} label="Avg confidence" value={`${insights.avgConfidence}%`} />
        <MetricCard icon={Coins} label="Total rewards" value={insights.totalRewards || 0} />
      </div>

      <div className="insights-grid">
        {/* Category Distribution */}
        <div className="insight-card">
          <h3><Recycle size={16} /> Category Distribution</h3>
          <div className="insight-bars">
            {Object.entries(insights.categoryDistribution || {}).map(([cat, count]) => {
              const pct = insights.totalReports ? Math.round((count / insights.totalReports) * 100) : 0;
              const catMeta = categories.find(c => c.id === cat);
              return (
                <div key={cat} className="insight-bar-row">
                  <span className="insight-bar-label">{catMeta?.label || cat}</span>
                  <div className="insight-bar-track">
                    <div className="insight-bar-fill" style={{ width: `${pct}%`, background: catMeta?.color || "#888" }} />
                  </div>
                  <span className="insight-bar-value">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Status Distribution */}
        <div className="insight-card">
          <h3><Activity size={16} /> Status Distribution</h3>
          <div className="insight-bars">
            {Object.entries(insights.statusDistribution || {}).map(([status, count]) => {
              const pct = insights.totalReports ? Math.round((count / insights.totalReports) * 100) : 0;
              const sMeta = statusMeta[status];
              return (
                <div key={status} className="insight-bar-row">
                  <span className="insight-bar-label">{status}</span>
                  <div className="insight-bar-track">
                    <div className="insight-bar-fill" style={{ width: `${pct}%`, background: sMeta?.color || "#888" }} />
                  </div>
                  <span className="insight-bar-value">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hotspots */}
        <div className="insight-card">
          <h3><MapPin size={16} /> Hotspot Locations</h3>
          <div className="insight-list">
            {(insights.hotspots || []).map((h, i) => (
              <div key={i} className="insight-list-item">
                <span className="hotspot-rank">#{i + 1}</span>
                <span>{h.location}</span>
                <strong>{h.count} reports</strong>
              </div>
            ))}
            {(!insights.hotspots || insights.hotspots.length === 0) && <p className="insight-empty">No hotspot data yet.</p>}
          </div>
        </div>

        {/* AI Recommendations */}
        <div className="insight-card insight-card-wide">
          <h3><Sparkles size={16} /> AI Recommendations</h3>
          {(insights.recommendations || []).length > 0 ? (
            <ul className="insight-recommendations">
              {insights.recommendations.map((rec, i) => (
                <li key={i}><Bot size={14} /> {rec}</li>
              ))}
            </ul>
          ) : (
            <p className="insight-empty">All metrics are within normal ranges. No urgent recommendations.</p>
          )}
        </div>
      </div>

      {/* Agent Thinking */}
      {insights.thinking && insights.thinking.length > 0 && (
        <div className="insight-card">
          <details className="agent-thinking">
            <summary><Brain size={14} /> Agent reasoning process</summary>
            <ul>
              {insights.thinking.map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          </details>
        </div>
      )}
    </section>
  );
}

function CategoryStrip() {
  return (
    <div className="category-strip">
      {categories.map((category) => {
        const Icon = category.icon;
        return (
          <button key={category.id} style={{ "--accent": category.color }}>
            <Icon size={20} />
            <span>{category.label}</span>
            <strong>+{category.reward}</strong>
          </button>
        );
      })}
    </div>
  );
}

function CityMap({ reports, selectedReport, setSelectedReport }) {
  const center = selectedReport?.latitude && selectedReport?.longitude
    ? { latitude: selectedReport.latitude, longitude: selectedReport.longitude }
    : { latitude: 20.5937, longitude: 78.9629 };
  const bboxDelta = 0.02;
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${center.longitude - bboxDelta},${center.latitude - bboxDelta},${center.longitude + bboxDelta},${center.latitude + bboxDelta}&layer=mapnik&marker=${center.latitude},${center.longitude}`;

  return (
    <section className="map-panel">
      <div className="section-heading compact">
        <div>
          <span className="eyebrow">Location</span>
          <h2>Issue map</h2>
        </div>
      </div>
      <div className="city-map">
        <iframe title="City map" src={mapSrc} frameBorder="0" scrolling="no" loading="lazy" allowFullScreen />
      </div>
      <div className="map-report-list">
        {reports.map((report) => (
          <button key={report.id} className={`map-report-pill ${selectedReport?.id === report.id ? "active" : ""}`} onClick={() => setSelectedReport(report)}>
            {report.id}
          </button>
        ))}
      </div>
    </section>
  );
}

function ReportDetails({ report }) {
  if (!report) return null;
  const category = categories.find((item) => item.id === report.category) || categories[0];
  const Icon = category.icon;
  const reportStatusMeta = statusMeta[report.status] || statusMeta.Pending;

  return (
    <aside className="detail-panel">
      <img src={report.image} alt={report.title} />
      <div className="detail-body">
        <div className="detail-top">
          <span className="status-chip" style={{ "--status": reportStatusMeta.color }}>{reportStatusMeta.label}</span>
          <span className="reward-chip"><Coins size={15} /> +{report.reward} CVC</span>
        </div>
        <h2>{report.title}</h2>
        <p><MapPin size={16} /> {report.location}</p>
        <div className="detail-metrics">
          <span><Icon size={17} /> {category.label}</span>
          <span><Gauge size={17} /> {report.severity}</span>
          <span><ShieldCheck size={17} /> {report.confidence}% AI</span>
        </div>
        {/* Agent badges */}
        {report.agentTrail && report.agentTrail.length > 0 && (
          <div className="agent-badges">
            {report.agentTrail.map((entry, idx) => {
              const meta = agentMeta[entry.agent] || agentMeta.Orchestrator;
              return (
                <span key={idx} className="agent-badge" style={{ "--agent-color": meta.color }}>
                  <Bot size={12} /> {meta.label}
                </span>
              );
            })}
          </div>
        )}
        {report.resolution && (
          <div className="before-after">
            <div><span>Before</span><img src={report.image} alt="" /></div>
            <div><span>After</span><img src={report.resolution.image} alt="" /></div>
          </div>
        )}
        <div className="timeline">
          {["Pending", "Verified", "Assigned", "In Progress", "Resolved"].map((step) => {
            const activeIndex = ["Pending", "Verified", "Assigned", "In Progress", "Resolved"].indexOf(report.status);
            const stepIndex = ["Pending", "Verified", "Assigned", "In Progress", "Resolved"].indexOf(step);
            return <div key={step} className={stepIndex <= activeIndex ? "done" : ""}><span />{step}</div>;
          })}
        </div>
        {/* Inline Agent Activity */}
        <AgentActivityPanel trail={report.agentTrail} />
      </div>
    </aside>
  );
}

function ReportFeed({ reports, setSelectedReport }) {
  return (
    <section className="report-feed">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Latest reports</span>
          <h2>City issue feed</h2>
        </div>
      </div>
      <div className="feed-grid">
        {reports.map((report) => <ReportCard key={report.id} report={report} onClick={() => setSelectedReport(report)} />)}
      </div>
    </section>
  );
}

function ReportCard({ report, onClick }) {
  const category = categories.find((item) => item.id === report.category) || categories[0];
  const Icon = category.icon;
  const reportStatusMeta = statusMeta[report.status] || statusMeta.Pending;
  const hasAgents = report.agentTrail && report.agentTrail.length > 0;
  return (
    <button className="report-card" onClick={onClick}>
      <img src={report.image} alt="" />
      <div>
        <div className="card-top-row">
          <span className="status-chip" style={{ "--status": reportStatusMeta.color }}>{reportStatusMeta.label}</span>
          {hasAgents && <span className="agent-chip"><Bot size={12} /> {report.agentTrail.length} agents</span>}
        </div>
        <h3>{report.title}</h3>
        <p><MapPin size={14} /> {report.location}</p>
        <div className="card-footer">
          <span><Icon size={15} /> {category.label}</span>
          <strong>{report.id}</strong>
        </div>
      </div>
    </button>
  );
}

function IssueRow({ report, onClick, adminControls, onStatus, onAssignee, onResolve, showResolution }) {
  const meta = statusMeta[report.status] || statusMeta.Pending;
  const hasAgents = report.agentTrail && report.agentTrail.length > 0;
  return (
    <div className="queue-row" onClick={onClick}>
      <img src={report.image} alt="" />
      <div>
        <strong>{report.id} - {report.title}</strong>
        <span>{report.ward} - {report.location} - {report.confidence}% AI match</span>
        <span>Assigned: {report.assignedTo || "Awaiting assignment"}</span>
        {hasAgents && <span className="agent-inline-badge"><Bot size={13} /> Processed by {report.agentTrail.length} AI agents</span>}
        {showResolution && report.resolution && <span>After proof available: {report.resolution.note}</span>}
      </div>
      <span className="status-chip" style={{ "--status": meta.color }}>{meta.label}</span>
      {adminControls && (
        <input
          value={report.assignedTo || ""}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onAssignee(e.target.value)}
          placeholder="Assign authority"
        />
      )}
      {adminControls && (
        <select value={report.status} onChange={(e) => onStatus(e.target.value)} onClick={(e) => e.stopPropagation()}>
          {Object.keys(statusMeta).map((status) => <option key={status}>{status}</option>)}
        </select>
      )}
      {onResolve && !["Resolved", "Declined"].includes(report.status) && (
        <button className="ghost-btn" onClick={(e) => { e.stopPropagation(); onResolve(); }}><Upload size={16} /> Completion</button>
      )}
    </div>
  );
}

function WalletView({ reports, stats }) {
  const earnedReports = reports.filter((report) => ["Verified", "Assigned", "In Progress", "Resolved"].includes(report.status));
  return (
    <section className="wallet-screen">
      <div className="work-header">
        <div>
          <span className="eyebrow"><Wallet size={16} /> Civic wallet</span>
          <h1>{stats.rewards} CVC</h1>
          <p>Prototype Civic Coin balance for verified issue submissions.</p>
        </div>
      </div>
      <div className="transactions">
        <h2>Reward history</h2>
        {earnedReports.map((report) => (
          <div className="transaction" key={report.id}>
            <div className="coin-icon"><Coins size={20} /></div>
            <div>
              <strong>+{report.reward} CVC</strong>
              <span>{report.title}</span>
            </div>
            <small>{report.status}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function ReportModal({ onClose, onSubmit, city }) {
  const [form, setForm] = useState({
    title: "",
    category: "garbage",
    city: city === "All Cities" ? "Delhi" : city,
    ward: "Ward 11",
    location: "Requesting GPS location...",
    severity: "Medium",
    image: "",
    latitude: null,
    longitude: null
  });
  const [locationStatus, setLocationStatus] = useState("Asking for device permission...");

  useEffect(() => {
    if (!navigator.geolocation) {
      setForm((prev) => ({ ...prev, location: "Location unavailable on this browser" }));
      setLocationStatus("Geolocation is not supported in this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const fallback = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
        setForm((prev) => ({ ...prev, location: fallback, latitude, longitude }));
        setLocationStatus(`GPS ready - ${fallback}`);
      },
      () => {
        setForm((prev) => ({ ...prev, location: "Current GPS location" }));
        setLocationStatus("Location permission was denied. You can still type in the area manually.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  const handleImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((prev) => ({ ...prev, image: reader.result }));
    reader.readAsDataURL(file);
  };

  return (
    <div className="modal-backdrop">
      <form className="report-modal" onSubmit={(event) => { event.preventDefault(); onSubmit(form); }}>
        <div className="modal-header">
          <div>
            <span className="eyebrow">New issue</span>
            <h2>Upload evidence</h2>
          </div>
          <button type="button" onClick={onClose} className="icon-btn"><X size={20} /></button>
        </div>
        <label className="upload-box">
          {form.image ? <img src={form.image} alt="Preview" /> : <><Upload size={28} /><span>Click to upload image proof</span></>}
          <input type="file" accept="image/*" capture="environment" onChange={handleImage} />
        </label>
        <div className="form-grid">
          <label>Report title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Garbage near park gate" /></label>
          <label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{categories.map((c) => <option value={c.id} key={c.id}>{c.label}</option>)}</select></label>
          <label>City<select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}><option>Delhi</option><option>Mumbai</option><option>Bengaluru</option></select></label>
          <label>Ward<input value={form.ward} onChange={(e) => setForm({ ...form, ward: e.target.value })} /></label>
          <label className="wide">Location<input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /><small>{locationStatus}</small></label>
          <label>Severity<select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></label>
        </div>
        <div className="modal-note"><Bot size={17} /> AI agents will autonomously verify, route, and track this report after submission.</div>
        <button className="primary-btn large" type="submit"><Coins size={19} /> Submit issue</button>
      </form>
    </div>
  );
}

function ResolutionModal({ report, onClose, onSubmit }) {
  const [form, setForm] = useState({
    image: "",
    note: "",
    location: report.location,
    category: report.category,
    sameLocation: true
  });

  const handleImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((prev) => ({ ...prev, image: reader.result }));
    reader.readAsDataURL(file);
  };

  return (
    <div className="modal-backdrop">
      <form className="report-modal" onSubmit={(event) => { event.preventDefault(); onSubmit(form); }}>
        <div className="modal-header">
          <div>
            <span className="eyebrow">Completion proof</span>
            <h2>{report.id}</h2>
          </div>
          <button type="button" onClick={onClose} className="icon-btn"><X size={20} /></button>
        </div>
        <div className="before-after">
          <div><span>Original</span><img src={report.image} alt="" /></div>
          <label className="upload-box compact">
            {form.image ? <img src={form.image} alt="Completion preview" /> : <><Upload size={24} /><span>Upload after image</span></>}
            <input type="file" accept="image/*" capture="environment" onChange={handleImage} />
          </label>
        </div>
        <div className="form-grid">
          <label className="wide">Completion note<input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Garbage cleared and site cleaned" /></label>
          <label className="wide">Location<input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
          <label className="check-row"><input type="checkbox" checked={form.sameLocation} onChange={(e) => setForm({ ...form, sameLocation: e.target.checked })} /> Same assigned location</label>
        </div>
        <div className="modal-note"><Bot size={17} /> Resolution Agent will compare original evidence, location, and completion proof before marking resolved.</div>
        <button className="primary-btn large" type="submit"><CheckCircle2 size={19} /> Verify completion</button>
      </form>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value }) {
  return (
    <div className="metric-card">
      <Icon size={21} />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
