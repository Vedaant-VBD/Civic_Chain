import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  Camera,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  ClipboardCheck,
  Coins,
  Filter,
  Flame,
  Gauge,
  ImagePlus,
  Leaf,
  LocateFixed,
  MapPin,
  Menu,
  MessageSquareText,
  Navigation,
  Recycle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrafficCone,
  Trophy,
  Upload,
  Wallet,
  Waves,
  X
} from "lucide-react";
import { evaluateReport } from "./lib/verification.js";
import "./styles.css";

const categories = [
  { id: "garbage", label: "Garbage", icon: Recycle, reward: 18, color: "#16a34a" },
  { id: "pothole", label: "Pothole", icon: TrafficCone, reward: 24, color: "#d97706" },
  { id: "traffic", label: "Traffic Violation", icon: ShieldCheck, reward: 30, color: "#dc2626" },
  { id: "streetlight", label: "Streetlight", icon: Flame, reward: 14, color: "#9333ea" },
  { id: "water", label: "Water Leakage", icon: Waves, reward: 22, color: "#0284c7" },
  { id: "pollution", label: "Pollution", icon: Leaf, reward: 26, color: "#059669" }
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
    time: "12 min ago",
    x: 62,
    y: 38,
    image:
      "https://images.unsplash.com/photo-1523419409543-a5e549c1faa8?auto=format&fit=crop&w=900&q=80"
  },
  {
    id: "CC-2042",
    title: "Garbage pile outside market lane",
    category: "garbage",
    city: "Delhi",
    ward: "Ward 09",
    location: "Lajpat Nagar Central Market",
    latitude: 28.5662,
    longitude: 77.2430,
    severity: "Medium",
    status: "Verified",
    confidence: 91,
    reward: 22,
    reporter: "Naina",
    time: "28 min ago",
    x: 33,
    y: 56,
    image:
      "https://images.unsplash.com/photo-1604187351574-c75ca79f5807?auto=format&fit=crop&w=900&q=80"
  },
  {
    id: "CC-2043",
    title: "Rider without helmet captured",
    category: "traffic",
    city: "Delhi",
    ward: "Zone 03",
    location: "ITO Signal",
    latitude: 28.6270,
    longitude: 77.2410,
    severity: "High",
    status: "Review",
    confidence: 87,
    reward: 30,
    reporter: "Kabir",
    time: "43 min ago",
    x: 70,
    y: 64,
    image:
      "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80"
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
    time: "1 hr ago",
    x: 48,
    y: 75,
    image:
      "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=900&q=80"
  },
  {
    id: "CC-2045",
    title: "Streetlight not working",
    category: "streetlight",
    city: "Mumbai",
    ward: "Ward 04",
    location: "Bandra West",
    latitude: 19.0544,
    longitude: 72.8400,
    severity: "Low",
    status: "Pending",
    confidence: 79,
    reward: 14,
    reporter: "Riya",
    time: "2 hr ago",
    x: 24,
    y: 31,
    image:
      "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=80"
  }
];

const statusMeta = {
  Pending: { color: "#f97316", label: "Pending" },
  Review: { color: "#8b5cf6", label: "AI Review" },
  Verified: { color: "#2563eb", label: "Verified" },
  Assigned: { color: "#0f766e", label: "Assigned" },
  Resolved: { color: "#16a34a", label: "Resolved" },
  Declined: { color: "#ef4444", label: "Declined" }
};

function computeMapPosition(latitude, longitude) {
  if (typeof latitude !== "number" || typeof longitude !== "number") {
    return [18 + Math.floor(Math.random() * 68), 18 + Math.floor(Math.random() * 66)];
  }

  const x = 10 + (((longitude + 180) / 360) * 80);
  const y = 10 + ((1 - ((latitude + 90) / 180)) * 80);

  return [Math.min(88, Math.max(10, x)), Math.min(88, Math.max(10, y))];
}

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
  const [reports, setReports] = useLocalReports();
  const [activeView, setActiveView] = useState("citizen");
  const [selectedReport, setSelectedReport] = useState(reports[0]);
  const [showReportForm, setShowReportForm] = useState(false);
  const [city, setCity] = useState("Delhi");
  const [search, setSearch] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const matchesCity = city === "All Cities" || report.city === city;
      const query = `${report.title} ${report.location} ${report.category}`.toLowerCase();
      return matchesCity && query.includes(search.toLowerCase());
    });
  }, [reports, city, search]);

  const stats = useMemo(() => {
    const verified = reports.filter((r) => ["Verified", "Assigned", "Resolved"].includes(r.status));
    const resolved = reports.filter((r) => r.status === "Resolved");
    return {
      total: reports.length,
      verified: verified.length,
      resolved: resolved.length,
      rewards: verified.reduce((sum, r) => sum + r.reward, 0),
      avgConfidence: Math.round(reports.reduce((sum, r) => sum + r.confidence, 0) / reports.length)
    };
  }, [reports]);

  const submitReport = async (payload) => {
    const category = categories.find((item) => item.id === payload.category);
    const evaluation = await evaluateReport(payload);
    const now = Date.now();
    const [x, y] = computeMapPosition(payload.latitude, payload.longitude);
    const newReport = {
      id: `CC-${Math.floor(3000 + Math.random() * 5999)}`,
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
      reporter: "You",
      time: "just now",
      x,
      y,
      image: payload.image || "https://images.unsplash.com/photo-1569323111950-42fe84f6f103?auto=format&fit=crop&w=900&q=80",
      createdAt: now,
      verificationReason: evaluation.reason
    };
    const next = [newReport, ...reports];
    setReports(next);
    setSelectedReport(newReport);
    setShowReportForm(false);
    setActiveView("citizen");
    setFeedbackMessage(evaluation.approved ? "Report submitted and rewarded after successful verification." : evaluation.reason);
  };

  const updateStatus = (id, status) => {
    const next = reports.map((report) => (report.id === id ? { ...report, status } : report));
    setReports(next);
    setSelectedReport(next.find((report) => report.id === id) || selectedReport);
  };

  return (
    <div className="app-shell">
      <Sidebar activeView={activeView} setActiveView={setActiveView} />
      <main className="main-panel">
        <Topbar city={city} setCity={setCity} search={search} setSearch={setSearch} onReport={() => setShowReportForm(true)} />
        {activeView === "citizen" && (
          <CitizenView
            reports={filteredReports}
            stats={stats}
            selectedReport={selectedReport}
            setSelectedReport={setSelectedReport}
            onReport={() => setShowReportForm(true)}
            feedbackMessage={feedbackMessage}
          />
        )}
        {activeView === "admin" && (
          <AdminView reports={filteredReports} stats={stats} updateStatus={updateStatus} setSelectedReport={setSelectedReport} />
        )}
        {activeView === "wallet" && <WalletView reports={reports} stats={stats} />}
      </main>
      {showReportForm && <ReportModal onClose={() => setShowReportForm(false)} onSubmit={submitReport} city={city} />}
    </div>
  );
}

function Sidebar({ activeView, setActiveView }) {
  const nav = [
    { id: "citizen", label: "Citizen Hub", icon: Sparkles },
    { id: "admin", label: "Gov Dashboard", icon: BarChart3 },
    { id: "wallet", label: "Civic Wallet", icon: Wallet }
  ];
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><Leaf size={22} /></div>
        <div>
          <strong>CivicChain</strong>
          <span>Sustainable city rewards</span>
        </div>
      </div>
      <nav className="nav-list">
        {nav.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} className={activeView === item.id ? "active" : ""} onClick={() => setActiveView(item.id)}>
              <Icon size={19} />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="side-card">
        <div className="mini-badge"><Coins size={16} /> Solana Devnet</div>
        <h3>Civic Coins</h3>
        <p>Verified reports mint impact rewards without touching real cash redemption yet.</p>
      </div>
    </aside>
  );
}

function Topbar({ city, setCity, search, setSearch, onReport }) {
  return (
    <header className="topbar">
      <button className="mobile-menu"><Menu size={20} /></button>
      <div className="search-box">
        <Search size={18} />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search issue, area, category..." />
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
      <button className="primary-btn" onClick={onReport}><Camera size={18} /> Report Issue</button>
    </header>
  );
}

function CitizenView({ reports, stats, selectedReport, setSelectedReport, onReport, feedbackMessage }) {
  return (
    <section className="screen-grid">
      {feedbackMessage && <div className="feedback-banner">{feedbackMessage}</div>}
      <div className="hero-panel">
        <div className="hero-copy">
          <span className="eyebrow"><ShieldCheck size={16} /> Citizen-powered civic intelligence</span>
          <h1>Report city problems. Earn Civic Coins. Help authorities act faster.</h1>
          <p>Turn everyday civic observations into verified SDG impact stories for cleaner streets, safer roads, and smarter public services.</p>
          <div className="hero-actions">
            <button className="primary-btn large" onClick={onReport}><ImagePlus size={20} /> Submit New Report</button>
            <button className="ghost-btn"><Navigation size={19} /> View Nearby Issues</button>
          </div>
        </div>
        <div className="impact-stack">
          <MetricCard icon={ClipboardCheck} label="Total Reports" value={stats.total} />
          <MetricCard icon={ShieldCheck} label="Verified" value={stats.verified} />
          <MetricCard icon={Coins} label="Coins Earned" value={stats.rewards} />
        </div>
      </div>

      <CategoryStrip />

      <div className="content-layout">
        <CityMap reports={reports} selectedReport={selectedReport} setSelectedReport={setSelectedReport} />
        <ReportDetails report={selectedReport || reports[0]} />
      </div>

      <section className="report-feed">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Live city feed</span>
            <h2>Latest civic signals</h2>
          </div>
          <button className="filter-btn"><Filter size={17} /> Filters</button>
        </div>
        <div className="feed-grid">
          {reports.map((report) => <ReportCard key={report.id} report={report} onClick={() => setSelectedReport(report)} />)}
        </div>
      </section>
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
  const defaultCenter = { latitude: 20.5937, longitude: 78.9629, zoom: 5 };
  const reportCenter = selectedReport?.latitude && selectedReport?.longitude
    ? { latitude: selectedReport.latitude, longitude: selectedReport.longitude, zoom: 15 }
    : defaultCenter;

  const bboxDelta = 0.02;
  const minLat = reportCenter.latitude - bboxDelta;
  const minLon = reportCenter.longitude - bboxDelta;
  const maxLat = reportCenter.latitude + bboxDelta;
  const maxLon = reportCenter.longitude + bboxDelta;

  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${minLon},${minLat},${maxLon},${maxLat}&layer=mapnik&marker=${reportCenter.latitude},${reportCenter.longitude}`;

  return (
    <section className="map-panel">
      <div className="section-heading compact">
        <div>
          <span className="eyebrow">City map</span>
          <h2>Verified report location</h2>
        </div>
        <span className="live-pill"><span /> Live</span>
      </div>
      <div className="city-map">
        <iframe
          title="City map"
          src={mapSrc}
          frameBorder="0"
          scrolling="no"
          loading="lazy"
          allowFullScreen
        />
      </div>
      <div className="map-report-list">
        {reports.map((report) => (
          <button key={report.id} className={`map-report-pill ${selectedReport?.id === report.id ? 'active' : ''}`} onClick={() => setSelectedReport(report)}>
            {report.title}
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
        <div className="timeline">
          {["Submitted", "AI Check", "Official Verification", "Department Assigned", "Resolved"].map((step, index) => {
            const activeIndex = ["Pending", "Review", "Verified", "Assigned", "Resolved"].indexOf(report.status);
            return <div key={step} className={index <= activeIndex ? "done" : ""}><span />{step}</div>;
          })}
        </div>
      </div>
    </aside>
  );
}

function ReportCard({ report, onClick }) {
  const category = categories.find((item) => item.id === report.category) || categories[0];
  const Icon = category.icon;
  const reportStatusMeta = statusMeta[report.status] || statusMeta.Pending;
  return (
    <button className="report-card" onClick={onClick}>
      <img src={report.image} alt="" />
      <div>
        <span className="status-chip" style={{ "--status": reportStatusMeta.color }}>{reportStatusMeta.label}</span>
        <h3>{report.title}</h3>
        <p><MapPin size={14} /> {report.location}</p>
        <div className="card-footer">
          <span><Icon size={15} /> {category.label}</span>
          <strong>+{report.reward} CVC</strong>
        </div>
      </div>
    </button>
  );
}

function AdminView({ reports, stats, updateStatus, setSelectedReport }) {
  const pending = reports.filter((report) => report.status !== "Resolved");
  return (
    <section className="admin-screen">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Government command center</span>
          <h1>Ward-level issue triage</h1>
        </div>
        <button className="ghost-btn"><Bell size={18} /> Dispatch Alerts</button>
      </div>
      <div className="admin-metrics">
        <MetricCard icon={AlertTriangle} label="Open Cases" value={pending.length} />
        <MetricCard icon={CheckCircle2} label="Resolved" value={stats.resolved} />
        <MetricCard icon={Gauge} label="AI Confidence" value={`${stats.avgConfidence}%`} />
        <MetricCard icon={Award} label="Rewards Issued" value={stats.rewards} />
      </div>
      <div className="admin-layout">
        <div className="queue-panel">
          <div className="section-heading compact">
            <div>
              <span className="eyebrow">Verification queue</span>
              <h2>Incoming reports</h2>
            </div>
          </div>
          <div className="queue-list">
            {reports.map((report) => (
              <div className="queue-row" key={report.id} onClick={() => setSelectedReport(report)}>
                <img src={report.image} alt="" />
                <div>
                  <strong>{report.id} · {report.title}</strong>
                  <span>{report.ward} · {report.location} · {report.confidence}% AI match</span>
                </div>
                <select value={report.status} onChange={(e) => updateStatus(report.id, e.target.value)} onClick={(e) => e.stopPropagation()}>
                  {Object.keys(statusMeta).map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
        <div className="insights-panel">
          <h2>Action insights</h2>
          <Insight label="Garbage concentration" value="Lajpat + Karol Bagh need extra pickup slots" score={78} />
          <Insight label="Road repair urgency" value="3 high-severity potholes near transit corridors" score={64} />
          <Insight label="Traffic enforcement" value="Helmet violations trending around ITO peak hours" score={86} />
          <div className="policy-card">
            <Star size={20} />
            <strong>Trust system active</strong>
            <p>High-accuracy reporters get priority verification. Duplicates and manipulated uploads receive zero reward.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function WalletView({ reports, stats }) {
  const earnedReports = reports.filter((report) => ["Verified", "Assigned", "Resolved"].includes(report.status));
  return (
    <section className="wallet-screen">
      <div className="wallet-hero">
        <div>
          <span className="eyebrow"><Wallet size={16} /> Civic wallet</span>
          <h1>{stats.rewards} CVC</h1>
          <p>Solana devnet impact balance for verified civic reports tied to SDG action.</p>
        </div>
        <div className="wallet-card">
          <span>Connected wallet</span>
          <strong>8x9A...C1vC</strong>
          <small>Devnet · non-cash reward prototype</small>
        </div>
      </div>
      <div className="wallet-grid">
        <div className="transactions">
          <h2>Reward history</h2>
          {earnedReports.map((report) => (
            <div className="transaction" key={report.id}>
              <div className="coin-icon"><CircleDollarSign size={20} /></div>
              <div>
                <strong>+{report.reward} CVC</strong>
                <span>{report.title}</span>
              </div>
              <small>{report.status}</small>
            </div>
          ))}
        </div>
        <div className="leaderboard">
          <h2>City leaderboard</h2>
          {["You", "Naina", "Kabir", "Meera", "Aarav"].map((name, index) => (
            <div className="leader-row" key={name}>
              <span>{index + 1}</span>
              <strong>{name}</strong>
              <em>{340 - index * 46} CVC</em>
              {index === 0 && <Trophy size={17} />}
            </div>
          ))}
        </div>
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

  const formatPlaceName = (data) => {
    const address = data?.address || {};
    const parts = [
      address.neighbourhood,
      address.suburb,
      address.city_district,
      address.city || address.town || address.village,
      address.state,
      address.country
    ].filter(Boolean);

    return parts.slice(0, 4).join(", ");
  };

  useEffect(() => {
    if (!navigator.geolocation) {
      setForm((prev) => ({ ...prev, location: "Location unavailable on this browser" }));
      setLocationStatus("Geolocation is not supported in this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setLocationStatus("Resolving nearby area...");

        fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`)
          .then((response) => response.json())
          .then((data) => {
            const placeName = formatPlaceName(data) || `${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`;
            setForm((prev) => ({ ...prev, location: placeName, latitude, longitude }));
            setLocationStatus(`GPS ready · ${placeName}`);
          })
          .catch(() => {
            const fallback = `${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`;
            setForm((prev) => ({ ...prev, location: fallback, latitude, longitude }));
            setLocationStatus(`GPS ready · ${fallback}`);
          });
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
      <form
        className="report-modal"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(form);
        }}
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow">New civic report</span>
            <h2>Upload evidence</h2>
          </div>
          <button type="button" onClick={onClose} className="icon-btn"><X size={20} /></button>
        </div>
        <label className="upload-box">
          {form.image ? <img src={form.image} alt="Preview" /> : <><Upload size={28} /><span>Click to upload image proof</span></>}
          <input type="file" accept="image/*" onChange={handleImage} />
        </label>
        <div className="form-grid">
          <label>Report title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Garbage near park gate" /></label>
          <label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{categories.map((c) => <option value={c.id} key={c.id}>{c.label}</option>)}</select></label>
          <label>City<select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}><option>Delhi</option><option>Mumbai</option><option>Bengaluru</option></select></label>
          <label>Ward<input value={form.ward} onChange={(e) => setForm({ ...form, ward: e.target.value })} /></label>
          <label className="wide">
            Location
            <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <small style={{ display: "block", marginTop: "6px", color: "#475569" }}>{locationStatus}</small>
          </label>
          <label>Severity<select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></label>
        </div>
        <div className="modal-note">
          <LocateFixed size={17} />
          AI checks category match, duplicate location, unsafe content and privacy blur before Civic Coins are released.
        </div>
        <button className="primary-btn large" type="submit"><Coins size={19} /> Submit and estimate reward</button>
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

function Insight({ label, value, score }) {
  return (
    <div className="insight">
      <div>
        <strong>{label}</strong>
        <span>{value}</span>
      </div>
      <div className="score-ring" style={{ "--score": `${score}%` }}>{score}</div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
