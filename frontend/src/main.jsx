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
    title: "Large pothole near Rajiv Chowk metro gate",
    category: "pothole",
    city: "Delhi",
    ward: "Ward 11",
    location: "Rajiv Chowk Metro Gate 4, Connaught Place",
    latitude: 28.6315,
    longitude: 77.2167,
    gpsAccuracy: 16,
    severity: "High",
    status: "Assigned",
    confidence: 95,
    reward: 38,
    reporter: "Aarav Sharma",
    reporterEmail: "aarav.sharma@civicchain.in",
    assignedTo: "PWD New Delhi Zone",
    time: "30 hrs ago",
    createdAt: Date.now() - 30 * 60 * 60 * 1000,
    updatedAt: Date.now() - 30 * 60 * 60 * 1000,
    image: "/demo/pothole-active.jpg",
    routing: { department: "Public Works Department", zone: "New Delhi", priority: "urgent" },
    agentTrail: [
      {
        agent: "CitizenAssistantAgent",
        reason: "Report has all required information (photo evidence, GPS coordinates, descriptive title, and category match).",
        thinking: [
          "Checking report completeness for citizen assistance",
          "Image: provided",
          "Title: \"Large pothole near Rajiv Chowk metro gate\" (42 chars)",
          "Location: \"Rajiv Chowk Metro Gate 4, Connaught Place\"",
          "Decision: Report is complete"
        ],
        confidence: 97,
        timestamp: new Date(Date.now() - 30 * 3600000).toISOString()
      },
      {
        agent: "VerificationAgent",
        reason: "Report contains valid civic evidence, real street photograph, and matching pothole category description.",
        thinking: [
          "Analyzing report: \"Large pothole near Rajiv Chowk metro gate\"",
          "Category selected: pothole, detected: pothole (score 2)",
          "Image evidence: present (OpenCV sharpness & ORB keypoint check passed)",
          "Decision: APPROVE (confidence 95%)"
        ],
        confidence: 95,
        timestamp: new Date(Date.now() - 30 * 3600000 + 2000).toISOString()
      },
      {
        agent: "RoutingAgent",
        reason: "Routed to PWD New Delhi Zone (Public Works Department) with urgent priority based on HashMap O(1) lookup.",
        thinking: [
          "HashMap O(1) department lookup: Public Works Department",
          "Zone calculation: New Delhi (Ward 11)",
          "Severity: High → priority=urgent",
          "Assigned to: PWD New Delhi Zone"
        ],
        confidence: 96,
        timestamp: new Date(Date.now() - 30 * 3600000 + 4000).toISOString()
      }
    ]
  },
  {
    id: "CC-2043",
    title: "Water pipeline leakage near Shahdara main road",
    category: "water",
    city: "Delhi",
    ward: "Ward 11",
    location: "Shahdara Main Road, East Delhi",
    latitude: 28.6731,
    longitude: 77.2891,
    gpsAccuracy: 15,
    severity: "High",
    status: "Assigned",
    confidence: 95,
    reward: 38,
    reporter: "Priya Gupta",
    reporterEmail: "priya.g@civicchain.in",
    assignedTo: "Water East Zone",
    time: "4 hrs ago",
    createdAt: Date.now() - 4 * 60 * 60 * 1000,
    updatedAt: Date.now() - 4 * 60 * 60 * 1000,
    image: "/demo/water-before.jpg",
    routing: { department: "Water Supply Board", zone: "East", priority: "urgent" },
    agentTrail: [
      {
        agent: "CitizenAssistantAgent",
        reason: "Report has all required information (photo, GPS, title, location).",
        confidence: 96,
        timestamp: new Date(Date.now() - 4 * 3600000).toISOString()
      },
      {
        agent: "VerificationAgent",
        reason: "Report contains valid civic evidence, real water leakage photo, and matching category description.",
        thinking: [
          "Analyzing report: \"Water pipeline leakage near Shahdara main road\"",
          "Category selected: water, detected: water (score 3)",
          "Image evidence: present",
          "Decision: APPROVE (confidence 95%)"
        ],
        confidence: 95,
        timestamp: new Date(Date.now() - 4 * 3600000 + 2000).toISOString()
      },
      {
        agent: "RoutingAgent",
        reason: "Routed to Water East Zone (Water Supply Board / Delhi Jal Board) with urgent priority.",
        confidence: 95,
        timestamp: new Date(Date.now() - 4 * 3600000 + 4000).toISOString()
      }
    ]
  },
  {
    id: "CC-2042",
    title: "Broken unlit streetlight on residential lane",
    category: "streetlight",
    city: "Mumbai",
    ward: "Ward 07",
    location: "Pali Hill Road, Bandra West",
    latitude: 19.0607,
    longitude: 72.8265,
    gpsAccuracy: 18,
    severity: "Medium",
    status: "In Progress",
    confidence: 93,
    reward: 32,
    reporter: "Rohan Deshmukh",
    reporterEmail: "rohan.d@civicchain.in",
    assignedTo: "Electrical Central Zone",
    time: "6 hrs ago",
    createdAt: Date.now() - 6 * 60 * 60 * 1000,
    updatedAt: Date.now() - 2 * 60 * 60 * 1000,
    image: "/demo/streetlight-active.jpg",
    routing: { department: "Electricity Board", zone: "Central", priority: "normal" },
    agentTrail: [
      {
        agent: "CitizenAssistantAgent",
        reason: "Report has all required information. No citizen intervention needed.",
        confidence: 95,
        timestamp: new Date(Date.now() - 6 * 3600000).toISOString()
      },
      {
        agent: "VerificationAgent",
        reason: "Report contains valid civic evidence, evening street photo, and matching streetlight category keywords.",
        thinking: [
          "Analyzing report: \"Broken unlit streetlight on residential lane\"",
          "Category selected: streetlight, detected: streetlight (score 2)",
          "Image evidence: present",
          "Decision: APPROVE (confidence 93%)"
        ],
        confidence: 93,
        timestamp: new Date(Date.now() - 6 * 3600000 + 2000).toISOString()
      },
      {
        agent: "RoutingAgent",
        reason: "Routed to Electrical Central Zone (Electricity Board) with normal priority.",
        confidence: 94,
        timestamp: new Date(Date.now() - 6 * 3600000 + 4000).toISOString()
      }
    ]
  },
  {
    id: "CC-2038",
    title: "Overflowing garbage pile outside Lajpat Nagar market lane",
    category: "garbage",
    city: "Delhi",
    ward: "Ward 09",
    location: "Lajpat Nagar Central Market, Block B",
    latitude: 28.5662,
    longitude: 77.243,
    gpsAccuracy: 16,
    severity: "High",
    status: "Resolved",
    confidence: 97,
    reward: 38,
    reporter: "Naina Verma",
    reporterEmail: "naina.verma@civicchain.in",
    assignedTo: "Sanitation East Zone",
    time: "1 day ago",
    createdAt: Date.now() - 26 * 60 * 60 * 1000,
    updatedAt: Date.now() - 18 * 60 * 60 * 1000,
    image: "/demo/garbage-before.jpg",
    routing: { department: "Municipal Sanitation Dept", zone: "East", priority: "urgent" },
    resolution: {
      image: "/demo/garbage-after.jpg",
      note: "Garbage dump cleared, bin emptied and market lane swept clean by sanitation crew.",
      location: "Lajpat Nagar Central Market, Block B",
      latitude: 28.5663,
      longitude: 77.243,
      gpsAccuracy: 15,
      sameLocation: true,
      verifiedAt: "18 hrs ago",
      reason: "Resolution verified via ORB+RANSAC scene alignment (330 geometric inliers) and issue change detection.",
      geoVerification: { available: true, distanceMeters: 11.1, allowedRadiusMeters: 166, withinTolerance: true },
      cvVerification: {
        available: true,
        algorithm: "ORB + Hamming Ratio Test + RANSAC Homography",
        keypointsBefore: 1000,
        keypointsAfter: 1000,
        goodMatches: 335,
        inliers: 330,
        outliers: 5,
        inlierRatio: 0.985,
        homographyFound: true,
        sameScene: true,
        identicalImage: false,
        issueChanged: true,
        changeScore: 16.4
      }
    },
    agentTrail: [
      {
        agent: "CitizenAssistantAgent",
        reason: "Report has all required information (photo, GPS, title, location).",
        confidence: 96,
        timestamp: new Date(Date.now() - 26 * 3600000).toISOString()
      },
      {
        agent: "VerificationAgent",
        reason: "Report contains valid civic evidence, image proof, and matching garbage category description.",
        thinking: [
          "Analyzing report: \"Overflowing garbage pile outside Lajpat Nagar market lane\"",
          "Category selected: garbage, detected: garbage (score 2)",
          "Image evidence: present",
          "Decision: APPROVE (confidence 94%)"
        ],
        confidence: 94,
        timestamp: new Date(Date.now() - 26 * 3600000 + 2000).toISOString()
      },
      {
        agent: "RoutingAgent",
        reason: "Routed to Sanitation East Zone (Municipal Sanitation Dept) with urgent priority.",
        confidence: 95,
        timestamp: new Date(Date.now() - 26 * 3600000 + 4000).toISOString()
      },
      {
        agent: "ResolutionAgent",
        reason: "Resolution verified via ORB+RANSAC scene alignment (330 geometric inliers) and issue change detection.",
        thinking: [
          "Verifying resolution evidence:",
          "  After-image: provided",
          "  Haversine GPS distance: 11.1m (tolerance ≤ 166m) → PASS",
          "  Category match: YES",
          "  Resolution note: \"garbage dump cleared, bin emptied and market lane swept clean\" → resolved keywords: found",
          "  ORB+RANSAC CV: keypoints=(1000, 1000), Hamming matches=335, RANSAC inliers=330 (98%), sceneMatch=YES, changeScore=16.4",
          "  Decision: VERIFIED (confidence 97%)"
        ],
        confidence: 97,
        timestamp: new Date(Date.now() - 18 * 3600000).toISOString()
      }
    ]
  },
  {
    id: "CC-2039",
    title: "Burst municipal water pipe flooding Indiranagar service road",
    category: "water",
    city: "Bengaluru",
    ward: "Ward 18",
    location: "Indiranagar 12th Main Service Road",
    latitude: 12.9716,
    longitude: 77.6413,
    gpsAccuracy: 15,
    severity: "High",
    status: "Resolved",
    confidence: 96,
    reward: 38,
    reporter: "Meera Krishnan",
    reporterEmail: "meera.k@civicchain.in",
    assignedTo: "Water East Zone",
    time: "2 days ago",
    createdAt: Date.now() - 44 * 60 * 60 * 1000,
    updatedAt: Date.now() - 32 * 60 * 60 * 1000,
    image: "/demo/water-before.jpg",
    routing: { department: "Water Supply Board", zone: "East", priority: "urgent" },
    resolution: {
      image: "/demo/water-after.jpg",
      note: "Leaking water pipeline sealed with coupling clamp and road surface drained and dried.",
      location: "Indiranagar 12th Main Service Road",
      latitude: 12.9717,
      longitude: 77.6414,
      gpsAccuracy: 14,
      sameLocation: true,
      verifiedAt: "32 hrs ago",
      reason: "Resolution verified via ORB+RANSAC scene alignment (499 geometric inliers) and issue change detection.",
      geoVerification: { available: true, distanceMeters: 15.5, allowedRadiusMeters: 165, withinTolerance: true },
      cvVerification: {
        available: true,
        algorithm: "ORB + Hamming Ratio Test + RANSAC Homography",
        keypointsBefore: 1000,
        keypointsAfter: 1000,
        goodMatches: 507,
        inliers: 499,
        outliers: 8,
        inlierRatio: 0.984,
        homographyFound: true,
        sameScene: true,
        identicalImage: false,
        issueChanged: true,
        changeScore: 22.43
      }
    },
    agentTrail: [
      {
        agent: "CitizenAssistantAgent",
        reason: "Report has all required information. No citizen intervention needed.",
        confidence: 97,
        timestamp: new Date(Date.now() - 44 * 3600000).toISOString()
      },
      {
        agent: "VerificationAgent",
        reason: "Report contains valid civic evidence, real water leakage photo, and matching category description.",
        thinking: [
          "Analyzing report: \"Burst municipal water pipe flooding Indiranagar service road\"",
          "Category selected: water, detected: water (score 3)",
          "Image evidence: present",
          "Decision: APPROVE (confidence 95%)"
        ],
        confidence: 95,
        timestamp: new Date(Date.now() - 44 * 3600000 + 2000).toISOString()
      },
      {
        agent: "RoutingAgent",
        reason: "Routed to Water East Zone (Water Supply Board) with urgent priority.",
        confidence: 94,
        timestamp: new Date(Date.now() - 44 * 3600000 + 4000).toISOString()
      },
      {
        agent: "ResolutionAgent",
        reason: "Resolution verified via ORB+RANSAC scene alignment (499 geometric inliers) and issue change detection.",
        thinking: [
          "Verifying resolution evidence:",
          "  After-image: provided",
          "  Haversine GPS distance: 15.5m (tolerance ≤ 165m) → PASS",
          "  Category match: YES",
          "  Resolution note: \"leaking water pipeline sealed with coupling clamp and road drained\" → resolved keywords: found",
          "  ORB+RANSAC CV: keypoints=(1000, 1000), Hamming matches=507, RANSAC inliers=499 (98%), sceneMatch=YES, changeScore=22.4",
          "  Decision: VERIFIED (confidence 96%)"
        ],
        confidence: 96,
        timestamp: new Date(Date.now() - 32 * 3600000).toISOString()
      }
    ]
  },
  {
    id: "CC-2035",
    title: "Deep pothole near Bandra pedestrian crosswalk",
    category: "pothole",
    city: "Mumbai",
    ward: "Ward 14",
    location: "Hill Road Crosswalk, Bandra West",
    latitude: 19.0544,
    longitude: 72.8311,
    gpsAccuracy: 14,
    severity: "High",
    status: "Resolved",
    confidence: 98,
    reward: 38,
    reporter: "Kabir Malhotra",
    reporterEmail: "kabir.m@civicchain.in",
    assignedTo: "PWD Harbor Zone",
    time: "3 days ago",
    createdAt: Date.now() - 72 * 60 * 60 * 1000,
    updatedAt: Date.now() - 56 * 60 * 60 * 1000,
    image: "/demo/pothole-before.jpg",
    routing: { department: "Public Works Department", zone: "Harbor", priority: "urgent" },
    resolution: {
      image: "/demo/pothole-after.jpg",
      note: "Pothole filled and patched flush with fresh hot-mix asphalt.",
      location: "Hill Road Crosswalk, Bandra West",
      latitude: 19.0545,
      longitude: 72.8311,
      gpsAccuracy: 12,
      sameLocation: true,
      verifiedAt: "2 days ago",
      reason: "Resolution verified via ORB+RANSAC scene alignment (617 geometric inliers) and issue change detection.",
      geoVerification: { available: true, distanceMeters: 11.1, allowedRadiusMeters: 163, withinTolerance: true },
      cvVerification: {
        available: true,
        algorithm: "ORB + Hamming Ratio Test + RANSAC Homography",
        keypointsBefore: 1000,
        keypointsAfter: 1000,
        goodMatches: 617,
        inliers: 617,
        outliers: 0,
        inlierRatio: 1.0,
        homographyFound: true,
        sameScene: true,
        identicalImage: false,
        issueChanged: true,
        changeScore: 10.39
      }
    },
    agentTrail: [
      {
        agent: "CitizenAssistantAgent",
        reason: "Report has all required information. No citizen intervention needed.",
        confidence: 96,
        timestamp: new Date(Date.now() - 72 * 3600000).toISOString()
      },
      {
        agent: "VerificationAgent",
        reason: "Report contains valid civic evidence, street photo proof, and matching pothole description.",
        thinking: [
          "Analyzing report: \"Deep pothole near Bandra pedestrian crosswalk\"",
          "Category selected: pothole, detected: pothole (score 2)",
          "Image evidence: present",
          "Decision: APPROVE (confidence 95%)"
        ],
        confidence: 95,
        timestamp: new Date(Date.now() - 72 * 3600000 + 2000).toISOString()
      },
      {
        agent: "RoutingAgent",
        reason: "Routed to PWD Harbor Zone (Public Works Department) with urgent priority.",
        confidence: 95,
        timestamp: new Date(Date.now() - 72 * 3600000 + 4000).toISOString()
      },
      {
        agent: "ResolutionAgent",
        reason: "Resolution verified via ORB+RANSAC scene alignment (617 geometric inliers) and issue change detection.",
        thinking: [
          "Verifying resolution evidence:",
          "  After-image: provided",
          "  Haversine GPS distance: 11.1m (tolerance ≤ 163m) → PASS",
          "  Category match: YES",
          "  Resolution note: \"pothole filled and patched flush with fresh hot-mix asphalt\" → resolved keywords: found",
          "  ORB+RANSAC CV: keypoints=(1000, 1000), Hamming matches=617, RANSAC inliers=617 (100%), sceneMatch=YES, changeScore=10.4",
          "  Decision: VERIFIED (confidence 98%)"
        ],
        confidence: 98,
        timestamp: new Date(Date.now() - 56 * 3600000).toISOString()
      }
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

const REPORTS_STORAGE_KEY = "civicchain-reports-v3";

const departmentOptions = [
  { id: "water", label: "Water Leakage — Water Supply / Jal Board" },
  { id: "pothole", label: "Pothole — Public Works Dept (PWD)" },
  { id: "garbage", label: "Garbage — Municipal Sanitation Dept" },
  { id: "streetlight", label: "Streetlight — Electricity Board" },
  { id: "traffic", label: "Traffic Violation — Traffic Police" },
  { id: "pollution", label: "Pollution — Pollution Control Board" },
  { id: "all", label: "All Civic Categories (Multi-Dept / RWA)" }
];

const geoPresets = [
  { label: "Shahdara, Delhi (Ward 11)", city: "Delhi", ward: "Ward 11", jurisdiction: "Shahdara, East Delhi", latitude: 28.6731, longitude: 77.2891 },
  { label: "Connaught Place, Delhi (Ward 11)", city: "Delhi", ward: "Ward 11", jurisdiction: "Connaught Place, New Delhi", latitude: 28.6315, longitude: 77.2167 },
  { label: "Lajpat Nagar, Delhi (Ward 09)", city: "Delhi", ward: "Ward 09", jurisdiction: "Lajpat Nagar, South Delhi", latitude: 28.5662, longitude: 77.243 },
  { label: "Bandra West, Mumbai (Ward 14)", city: "Mumbai", ward: "Ward 14", jurisdiction: "Bandra West, Mumbai", latitude: 19.0544, longitude: 72.8311 },
  { label: "Indiranagar, Bengaluru (Ward 18)", city: "Bengaluru", ward: "Ward 18", jurisdiction: "Indiranagar, East Bengaluru", latitude: 12.9716, longitude: 77.6413 }
];

function haversineKm(lat1, lon1, lat2, lon2) {
  const vals = [lat1, lon1, lat2, lon2].map(Number);
  if (vals.some((v) => !Number.isFinite(v))) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(vals[2] - vals[0]);
  const dLon = toRad(vals[3] - vals[1]);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(vals[0])) * Math.cos(toRad(vals[2])) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

function inferAuthorityDepartment(user) {
  if (user?.department) return user.department;
  const text = `${user?.name || ""} ${user?.jurisdiction || ""}`.toLowerCase();
  if (/jal|water|sewage|drain|pipe|bwssb/.test(text)) return "water";
  if (/pwd|road|pothole|highway|public works/.test(text)) return "pothole";
  if (/sanitation|garbage|waste|mcd|swachh|clean/.test(text)) return "garbage";
  if (/electric|bses|bescom|light|power|discom/.test(text)) return "streetlight";
  if (/traffic|police|transport|rto/.test(text)) return "traffic";
  if (/pollution|environment|dpcc|cpcb|air/.test(text)) return "pollution";
  return "all";
}

function matchesAuthorityScope(report, authorityUser) {
  if (!authorityUser || authorityUser.role !== "authority") return true;

  // 1. Direct explicit assignment always matches
  if (authorityUser.email && report.assignedAuthorityEmail === authorityUser.email) return true;
  if (
    authorityUser.name &&
    report.assignedTo &&
    report.assignedTo.toLowerCase().includes(authorityUser.name.toLowerCase())
  ) {
    return true;
  }

  // 2. Department / issue category must match
  const authDept = inferAuthorityDepartment(authorityUser);
  if (authDept !== "all" && report.category !== authDept) return false;

  // 3. Geospatial Haversine geofence check (when both have GPS coords)
  const hasAuthGps =
    authorityUser.latitude !== null &&
    authorityUser.latitude !== undefined &&
    authorityUser.longitude !== null &&
    authorityUser.longitude !== undefined;
  const hasReportGps =
    report.latitude !== null &&
    report.latitude !== undefined &&
    report.longitude !== null &&
    report.longitude !== undefined;

  if (hasAuthGps && hasReportGps) {
    const distKm = haversineKm(authorityUser.latitude, authorityUser.longitude, report.latitude, report.longitude);
    const radiusKm = Number(authorityUser.serviceRadiusKm) || 10;
    return distKm !== null && distKm <= radiusKm;
  }

  // 4. City / Jurisdiction text matching fallback
  const authCity = (authorityUser.city || "").trim().toLowerCase();
  const authJuris = (authorityUser.jurisdiction || "").trim().toLowerCase();
  const authWard = (authorityUser.ward || "").trim().toLowerCase();
  const reportCity = (report.city || "").trim().toLowerCase();
  const reportLoc = `${report.location || ""} ${report.ward || ""} ${report.city || ""}`.toLowerCase();

  if (authCity && reportCity && authCity !== reportCity) return false;

  // Check if jurisdiction mentions a specific city name that conflicts with report city
  for (const knownCity of ["delhi", "mumbai", "bengaluru", "bangalore"]) {
    const canonical = knownCity === "bangalore" ? "bengaluru" : knownCity;
    if (authJuris.includes(knownCity) && reportCity && reportCity !== canonical) {
      return false;
    }
  }

  if (authWard && report.ward) {
    const rWard = report.ward.trim().toLowerCase();
    if (rWard !== authWard && !reportLoc.includes(authWard)) return false;
  }

  return true;
}

function useLocalReports() {
  const [reports, setReports] = useState(() => {
    try {
      // Clear legacy stale demo records so old mismatched placeholder data is removed
      localStorage.removeItem("civicchain-reports");
      localStorage.removeItem("civicchain-reports-v2");
      const saved = localStorage.getItem(REPORTS_STORAGE_KEY);
      if (!saved) return seedReports;
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : seedReports;
    } catch {
      return seedReports;
    }
  });

  const saveReports = (next) => {
    setReports(next);
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore localStorage quota exceeded for very large images; state still persists in memory.
    }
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
  const [selectedReport, setSelectedReport] = useState(reports[0] || null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [defaultCategory, setDefaultCategory] = useState("garbage");
  const [city, setCity] = useState("All Cities");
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
      const fieldMessages = Array.isArray(errorData.errors)
        ? errorData.errors.map((e) => e.message).filter(Boolean).join(" ")
        : "";
      throw new Error(fieldMessages || errorData.message || response.statusText || "Request failed.");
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

  const authorityScopedReports = useMemo(() => {
    if (user?.role !== "authority") return reports;
    return reports.filter((report) => matchesAuthorityScope(report, user));
  }, [reports, user]);

  const filteredReports = useMemo(() => {
    const base = user?.role === "authority" ? authorityScopedReports : reports;
    return base.filter((report) => {
      const matchesCity = city === "All Cities" || report.city === city;
      const query = `${report.title} ${report.location} ${report.category} ${report.ward}`.toLowerCase();
      return matchesCity && query.includes(search.toLowerCase());
    });
  }, [reports, authorityScopedReports, user, city, search]);

  const myReports = useMemo(() => {
    if (!user) return [];
    return reports.filter((report) => report.reporterEmail === user.email || report.reporter === user.name);
  }, [reports, user]);

  const stats = useMemo(() => {
    const base = user?.role === "authority" ? authorityScopedReports : reports;
    const active = base.filter((r) => !["Resolved", "Declined"].includes(r.status));
    const resolved = base.filter((r) => r.status === "Resolved");
    const verified = base.filter((r) => ["Verified", "Assigned", "In Progress", "Resolved"].includes(r.status));
    return {
      total: base.length,
      active: active.length,
      verified: verified.length,
      resolved: resolved.length,
      rewards: verified.reduce((sum, r) => sum + r.reward, 0),
      avgConfidence: base.length ? Math.round(base.reduce((sum, r) => sum + r.confidence, 0) / base.length) : 0
    };
  }, [reports, authorityScopedReports, user]);

  const submitReport = async (payload) => {
    const category = categories.find((item) => item.id === payload.category);
    setAgentProcessing(true);
    setFeedbackMessage("🤖 AI Agents are processing your report...");

    const reportId = `CC-${Math.floor(3000 + Math.random() * 5999)}`;
    const existingReports = reports.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      location: r.location,
      ward: r.ward,
      latitude: r.latitude,
      longitude: r.longitude,
      gpsAccuracy: r.gpsAccuracy,
      status: r.status,
      createdAt: r.createdAt
    }));

    // Try the agentic pipeline first
    let agentResult = null;
    try {
      agentResult = await fetchJson("/api/agent/process-report", {
        method: "POST",
        body: JSON.stringify({ ...payload, id: reportId, existingReports })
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

    const now = Date.now();
    const newReport = {
      id: reportId,
      title: payload.title || `${category.label} reported`,
      category: payload.category,
      city: payload.city,
      ward: payload.ward,
      location: payload.location,
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      gpsAccuracy: payload.gpsAccuracy ?? null,
      severity: payload.severity,
      status: evaluation.status,
      confidence: evaluation.confidence,
      reward: evaluation.reward,
      reporter: user?.name || "Citizen",
      reporterEmail: user?.email || "",
      assignedTo: evaluation.assignedTo || (evaluation.approved ? "Awaiting admin assignment" : "Not assigned"),
      assignedAuthorityEmail: evaluation.assignedAuthorityEmail || null,
      time: "just now",
      image: payload.image || "/demo/pothole-active.jpg",
      createdAt: now,
      updatedAt: now,
      verificationReason: evaluation.reason,
      agentTrail: evaluation.agentTrail || [],
      citizenAssistance: evaluation.citizenAssistance || null,
      routing: evaluation.routing || null,
      cvAnalysis: evaluation.cvAnalysis || null,
      duplicateWarning: evaluation.duplicateWarning || null,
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
      const dupNote = evaluation.duplicateWarning
        ? ` (Note: similar to ${evaluation.duplicateWarning.duplicateOfId})`
        : "";
      setFeedbackMessage(`✅ ${agentCount} AI Agents verified and routed your report. Assigned to: ${newReport.assignedTo}${dupNote}`);
    } else {
      const tip = evaluation.citizenAssistance?.suggestions?.[0]
        ? ` Suggestion: ${evaluation.citizenAssistance.suggestions[0]}`
        : "";
      setFeedbackMessage(`❌ AI Agent: ${evaluation.reason}${tip}`);
    }
  };

  const updateReport = (id, patch) => {
    const updatedPatch = { ...patch, updatedAt: Date.now() };
    const next = reports.map((report) => (report.id === id ? { ...report, ...updatedPatch } : report));
    setReports(next);
    setSelectedReport((prev) => {
      if (prev?.id === id) return next.find((report) => report.id === id) || prev;
      return prev;
    });
  };

  const completeReport = async (report, completion) => {
    setAgentProcessing(true);
    setFeedbackMessage(`🤖 Resolution Agent is running Haversine GPS + ORB/RANSAC CV checks on ${report.id}...`);

    let result;
    try {
      const agentResult = await fetchJson("/api/agent/verify-resolution", {
        method: "POST",
        body: JSON.stringify({ original: report, completion })
      });
      if (agentResult && agentResult.status) {
        result = agentResult;
      }
    } catch {
      // Fallback below
    }

    if (!result) {
      result = await evaluateResolution(report, completion);
    }

    const existingTrail = report.agentTrail || [];
    const resolutionEntry = {
      agent: "ResolutionAgent",
      reason: result.reason,
      thinking: result.thinking || [],
      confidence: result.confidence,
      timestamp: result.timestamp || new Date().toISOString()
    };

    updateReport(report.id, {
      status: result.status,
      confidence: result.confidence,
      resolution: {
        ...completion,
        verifiedAt: "just now",
        reason: result.reason,
        geoVerification: result.geoVerification || null,
        cvVerification: result.cvVerification || null
      },
      agentTrail: [...existingTrail, resolutionEntry]
    });
    setAgentProcessing(false);
    setFeedbackMessage(result.approved ? `🤖 Resolution Agent verified ${report.id}. Issue marked resolved.` : `❌ Resolution Agent: ${result.reason}`);
  };

  const openNewIssueModal = (categoryId = "garbage") => {
    setDefaultCategory(categoryId);
    setShowReportForm(true);
  };

  const appendFollowUpEntries = (followUpResults = []) => {
    if (!followUpResults.length) return;
    const byId = new Map(followUpResults.map((r) => [r.reportId, r]));
    const next = reports.map((report) => {
      const fu = byId.get(report.id);
      if (!fu) return report;
      const entry = {
        agent: "FollowUpAgent",
        reason: fu.reason,
        thinking: fu.thinking || [],
        confidence: fu.confidence,
        timestamp: fu.timestamp || new Date().toISOString()
      };
      return {
        ...report,
        followUpAction: fu.action,
        agentTrail: [...(report.agentTrail || []), entry]
      };
    });
    setReports(next);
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
          onReport={() => openNewIssueModal("garbage")}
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
            onReport={openNewIssueModal}
          />
        )}
        {activeView === "myIssues" && (
          <MyIssues reports={myReports} setSelectedReport={setSelectedReport} onReport={() => openNewIssueModal("garbage")} selectedReport={selectedReport} />
        )}
        {activeView === "authorityRequest" && <AuthorityRequest user={user} />}
        {activeView === "operations" && (
          <OperationsView
            role={user.role}
            user={user}
            reports={filteredReports}
            allReports={user.role === "authority" ? authorityScopedReports : reports}
            stats={stats}
            updateReport={updateReport}
            completeReport={completeReport}
            setSelectedReport={setSelectedReport}
            fetchJson={fetchJson}
            onFollowUpComplete={appendFollowUpEntries}
            setFeedbackMessage={setFeedbackMessage}
          />
        )}
        {activeView === "authorities" && <AuthorityAdmin fetchJson={fetchJson} />}
        {activeView === "wallet" && (
          <WalletView reports={user.role === "user" ? myReports : user.role === "authority" ? authorityScopedReports : reports} />
        )}
        {activeView === "aiInsights" && (
          <AIInsightsDashboard reports={user.role === "authority" ? authorityScopedReports : reports} fetchJson={fetchJson} />
        )}
      </main>
      {showReportForm && (
        <ReportModal
          onClose={() => setShowReportForm(false)}
          onSubmit={submitReport}
          city={city}
          initialCategory={defaultCategory}
        />
      )}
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
        <button className="primary-btn large" onClick={() => onReport("garbage")}><ImagePlus size={19} /> Upload issue</button>
      </div>
      <div className="metric-row">
        <MetricCard icon={ClipboardCheck} label="Total reports" value={stats.total} />
        <MetricCard icon={Gauge} label="AI confidence" value={`${stats.avgConfidence}%`} />
        <MetricCard icon={CheckCircle2} label="Resolved" value={stats.resolved} />
        <MetricCard icon={Coins} label="Coins issued" value={stats.rewards} />
      </div>
      <CategoryStrip onSelect={onReport} />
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

function OperationsView({ role, user, reports, allReports, stats, updateReport, completeReport, setSelectedReport, fetchJson, onFollowUpComplete, setFeedbackMessage }) {
  const [resolutionTarget, setResolutionTarget] = useState(null);
  const [followUpData, setFollowUpData] = useState(null);
  const [runningFollowUp, setRunningFollowUp] = useState(false);
  const actionable = reports.filter((report) => !["Resolved", "Declined"].includes(report.status));
  const authDeptId = role === "authority" ? inferAuthorityDepartment(user) : null;
  const authDeptLabel = departmentOptions.find((d) => d.id === authDeptId)?.label || authDeptId;

  const runFollowUpMonitor = async () => {
    setRunningFollowUp(true);
    try {
      const payloadReports = (allReports || reports).map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        assignedTo: r.assignedTo,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt || r.createdAt,
        category: r.category,
        severity: r.severity
      }));
      const data = await fetchJson("/api/agent/follow-up", {
        method: "POST",
        body: JSON.stringify({ reports: payloadReports })
      });
      setFollowUpData(data);
      onFollowUpComplete?.(data.results || []);
      setFeedbackMessage(
        `🤖 Follow-Up Agent scanned ${data.processed} active cases via Min-Heap SLA queue: ` +
        `${data.escalatedCount} escalated, ${data.reminderCount} reminders, ${data.waitingCount} within SLA.`
      );
    } catch (error) {
      setFeedbackMessage(`❌ Follow-Up Agent failed: ${error.message}`);
    } finally {
      setRunningFollowUp(false);
    }
  };

  return (
    <section className="admin-screen">
      <div className="section-heading">
        <div>
          <span className="eyebrow"><Bot size={14} /> {role === "admin" ? "Admin control" : "Authority workbench"}</span>
          <h1>{role === "admin" ? "Assign and monitor verified issues" : `${user?.name || "Authority"} — Scoped Issue Queue`}</h1>
        </div>
        <button className="primary-btn" onClick={runFollowUpMonitor} disabled={runningFollowUp}>
          <Activity size={18} /> {runningFollowUp ? "Checking SLA queue..." : "Run Follow-Up Monitor"}
        </button>
      </div>
      {role === "authority" && (
        <div className="jurisdiction-banner">
          <div className="jurisdiction-pills">
            <span className="agent-badge" style={{ "--agent-color": "#0f766e" }}>
              <Building2 size={13} /> Dept: {authDeptLabel}
            </span>
            {(user?.city || user?.ward || user?.jurisdiction) && (
              <span className="agent-badge" style={{ "--agent-color": "#1d4ed8" }}>
                <MapPin size={13} /> {[user.jurisdiction, user.ward, user.city].filter(Boolean).join(" • ")}
              </span>
            )}
            {user?.latitude !== null && user?.latitude !== undefined && user?.longitude !== null && user?.longitude !== undefined && (
              <span className="agent-badge" style={{ "--agent-color": "#6d28d9" }}>
                <LocateFixed size={13} /> Geotag: {Number(user.latitude).toFixed(4)}, {Number(user.longitude).toFixed(4)} ({user.serviceRadiusKm || 10} km Haversine radius)
              </span>
            )}
          </div>
          <small>Showing only complaints matching your department and geotagged jurisdiction.</small>
        </div>
      )}
      <div className="metric-row">
        <MetricCard icon={AlertTriangle} label="Open cases" value={actionable.length} />
        <MetricCard icon={CheckCircle2} label="Resolved" value={stats.resolved} />
        <MetricCard icon={Gauge} label="AI confidence" value={`${stats.avgConfidence}%`} />
        <MetricCard icon={Coins} label="Rewards issued" value={stats.rewards} />
      </div>
      {followUpData && (
        <div className="queue-panel followup-panel">
          <div className="section-heading compact">
            <div>
              <span className="eyebrow"><Activity size={13} /> Follow-Up Agent — {followUpData.scheduler}</span>
              <h2>SLA deadline priority queue ({followUpData.processed} active)</h2>
            </div>
          </div>
          <div className="followup-list">
            {(followUpData.results || []).map((item) => {
              const badgeColor =
                item.action === "escalate_to_admin" ? "#b91c1c" :
                item.action === "send_reminder" ? "#b45309" : "#15803d";
              const actionLabel =
                item.action === "escalate_to_admin" ? "Escalate to Admin" :
                item.action === "send_reminder" ? "Send Reminder" : "Within SLA";
              return (
                <div key={item.reportId} className="followup-row">
                  <div>
                    <strong>{item.reportId} — {item.title || "Report"}</strong>
                    <span>{item.reason}</span>
                    <small>Severity: {item.severity} • Stale: {item.staleHours}h / SLA: {item.threshold}h • Assigned: {item.assignedTo || "Unassigned"}</small>
                  </div>
                  <span className="status-chip" style={{ "--status": badgeColor }}>{actionLabel}</span>
                </div>
              );
            })}
            {(!followUpData.results || followUpData.results.length === 0) && (
              <p className="insight-empty">No open reports require follow-up right now.</p>
            )}
          </div>
        </div>
      )}
      <div className="queue-panel">
        <div className="section-heading compact">
          <div>
            <span className="eyebrow">Issue queue</span>
            <h2>{role === "authority" ? "Department & jurisdiction reports" : "Reports needing action"}</h2>
          </div>
        </div>
        {reports.length === 0 ? (
          <div className="empty-state">
            <ShieldCheck size={32} />
            <h2>No matching issues in your jurisdiction</h2>
            <p>
              Only complaints matching your department ({authDeptLabel}) and assigned area/geofence appear here.
              Unrelated city or other-department complaints are filtered out automatically.
            </p>
          </div>
        ) : (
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
        )}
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
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    authorityType: "government",
    department: "water",
    city: "Delhi",
    ward: "Ward 11",
    jurisdiction: "Shahdara, East Delhi",
    latitude: "28.6731",
    longitude: "77.2891",
    serviceRadiusKm: "10"
  });
  const [message, setMessage] = useState("");
  const [gpsStatus, setGpsStatus] = useState("Pick an area preset, enter coordinates, or click Use My GPS.");
  const [authorities, setAuthorities] = useState([]);

  const loadAuthorities = async () => {
    try {
      const data = await fetchJson("/api/auth/authorities");
      setAuthorities(data.authorities || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAuthorities();
  }, []);

  const applyPreset = (presetLabel) => {
    const preset = geoPresets.find((p) => p.label === presetLabel);
    if (!preset) return;
    setForm((prev) => ({
      ...prev,
      city: preset.city,
      ward: preset.ward,
      jurisdiction: preset.jurisdiction,
      latitude: String(preset.latitude),
      longitude: String(preset.longitude)
    }));
    setGpsStatus(`Geotagged to ${preset.label} (${preset.latitude}, ${preset.longitude})`);
  };

  const captureCurrentGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus("Browser geolocation is not supported.");
      return;
    }
    setGpsStatus("Fetching current GPS coordinates...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(5));
        const lng = Number(position.coords.longitude.toFixed(5));
        setForm((prev) => ({ ...prev, latitude: String(lat), longitude: String(lng) }));
        setGpsStatus(`Live GPS captured: ${lat}, ${lng}`);
      },
      () => {
        setGpsStatus("Location permission denied. Select a preset or type latitude/longitude manually.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        ...form,
        latitude: form.latitude !== "" ? Number(form.latitude) : null,
        longitude: form.longitude !== "" ? Number(form.longitude) : null,
        serviceRadiusKm: Number(form.serviceRadiusKm) || 10
      };
      const data = await fetchJson("/api/auth/authorities", { method: "POST", body: JSON.stringify(payload) });
      setMessage(
        `✅ ${data.authority.name} created (${departmentOptions.find((d) => d.id === data.authority.department)?.label || data.authority.department}, ` +
        `${data.authority.ward || data.authority.jurisdiction}, ${data.authority.city}). RoutingAgent will now allocate matching reports to this authority.`
      );
      setForm((prev) => ({ ...prev, name: "", email: "", password: "" }));
      loadAuthorities();
    } catch (error) {
      setMessage(`❌ ${error.message}`);
    }
  };

  const latNum = Number(form.latitude);
  const lngNum = Number(form.longitude);
  const hasValidPin = Number.isFinite(latNum) && Number.isFinite(lngNum) && form.latitude !== "" && form.longitude !== "";
  const pinMapSrc = hasValidPin
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${lngNum - 0.025},${latNum - 0.025},${lngNum + 0.025},${latNum + 0.025}&layer=mapnik&marker=${latNum},${lngNum}`
    : "";

  return (
    <section className="request-panel">
      <span className="eyebrow">Admin only — Department & Geotagged Provisioning</span>
      <h1>Add a concerned authority</h1>
      <p>
        Assign a specific department category, ward, and geotagged GPS geofence. Authorities will only see
        complaints matching their department and jurisdiction, and the Routing Agent will allocate new reports automatically.
      </p>
      {message && <div className="feedback-banner">{message}</div>}
      <form className="authority-form" onSubmit={submit}>
        <label>Authority name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Delhi Jal Board — Shahdara" /></label>
        <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="djb.shahdara@civicchain.in" /></label>
        <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" /></label>
        <label>
          Department / Issue Category
          <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
            {departmentOptions.map((dept) => <option key={dept.id} value={dept.id}>{dept.label}</option>)}
          </select>
        </label>
        <label>
          Authority Type
          <select value={form.authorityType} onChange={(e) => setForm({ ...form, authorityType: e.target.value })}>
            <option value="government">Government</option>
            <option value="rwa">RWA</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label>
          City
          <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
            <option>Delhi</option>
            <option>Mumbai</option>
            <option>Bengaluru</option>
          </select>
        </label>
        <label>Ward<input value={form.ward} onChange={(e) => setForm({ ...form, ward: e.target.value })} placeholder="e.g. Ward 11" /></label>
        <label>Jurisdiction / Area<input value={form.jurisdiction} onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })} placeholder="e.g. Shahdara, East Delhi" /></label>

        <div className="geotag-box wide">
          <div className="geotag-header">
            <strong><LocateFixed size={16} /> Jurisdiction Geotagging (Haversine Geofence)</strong>
            <div className="geotag-actions">
              <select defaultValue="" onChange={(e) => applyPreset(e.target.value)}>
                <option value="" disabled>Quick area preset...</option>
                {geoPresets.map((p) => <option key={p.label} value={p.label}>{p.label}</option>)}
              </select>
              <button type="button" className="ghost-btn" onClick={captureCurrentGps}><MapPin size={15} /> Use My GPS</button>
            </div>
          </div>
          <div className="geotag-coords">
            <label>Latitude<input type="number" step="0.0001" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} placeholder="28.6731" /></label>
            <label>Longitude<input type="number" step="0.0001" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} placeholder="77.2891" /></label>
            <label>Service Radius (km)<input type="number" step="0.5" min="0.5" max="100" value={form.serviceRadiusKm} onChange={(e) => setForm({ ...form, serviceRadiusKm: e.target.value })} /></label>
          </div>
          <small>{gpsStatus}</small>
          {hasValidPin && (
            <div className="geotag-map">
              <iframe title="Authority geofence preview" src={pinMapSrc} frameBorder="0" scrolling="no" loading="lazy" />
            </div>
          )}
        </div>

        <button className="primary-btn" type="submit"><UserPlus size={18} /> Create geotagged authority</button>
      </form>

      {authorities.length > 0 && (
        <div className="registered-authorities">
          <h3>Provisioned Authorities ({authorities.length})</h3>
          <div className="followup-list">
            {authorities.map((auth) => (
              <div key={auth.email} className="followup-row">
                <div>
                  <strong>{auth.name} ({auth.email})</strong>
                  <span>
                    Dept: {departmentOptions.find((d) => d.id === auth.department)?.label || auth.department} • {[auth.jurisdiction, auth.ward, auth.city].filter(Boolean).join(", ")}
                  </span>
                  {auth.latitude !== null && auth.latitude !== undefined && (
                    <small>Geotag: {Number(auth.latitude).toFixed(4)}, {Number(auth.longitude).toFixed(4)} • Radius: {auth.serviceRadiusKm || 10} km</small>
                  )}
                </div>
                <span className="status-chip" style={{ "--status": "#0f766e" }}>{auth.authorityType || "government"}</span>
              </div>
            ))}
          </div>
        </div>
      )}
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

function CategoryStrip({ onSelect }) {
  return (
    <div className="category-strip">
      {categories.map((category) => {
        const Icon = category.icon;
        return (
          <button key={category.id} type="button" style={{ "--accent": category.color }} onClick={() => onSelect?.(category.id)}>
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
        {report.duplicateWarning && (
          <div className="verification-callout warning">
            <AlertTriangle size={15} />
            <span>
              Possible duplicate of <strong>{report.duplicateWarning.duplicateOfId}</strong> ({report.duplicateWarning.similarity}% text match
              {report.duplicateWarning.distanceMeters !== null ? `, ${report.duplicateWarning.distanceMeters}m away` : ""}).
            </span>
          </div>
        )}
        {report.citizenAssistance?.suggestions?.length > 0 && (
          <div className="verification-callout info">
            <Sparkles size={15} />
            <div>
              <strong>Citizen Assistant suggestions:</strong>
              <ul>
                {report.citizenAssistance.suggestions.map((tip, idx) => <li key={idx}>{tip}</li>)}
              </ul>
            </div>
          </div>
        )}
        {report.resolution && (
          <>
            <div className="before-after">
              <div><span>Before</span><img src={report.image} alt="" /></div>
              <div><span>After</span><img src={report.resolution.image} alt="" /></div>
            </div>
            {(report.resolution.geoVerification || report.resolution.cvVerification) && (
              <div className="verification-badges">
                {report.resolution.geoVerification && (
                  <span className="agent-badge" style={{ "--agent-color": report.resolution.geoVerification.withinTolerance ? "#15803d" : "#b91c1c" }}>
                    <LocateFixed size={12} /> Haversine GPS: {report.resolution.geoVerification.distanceMeters}m (≤ {report.resolution.geoVerification.allowedRadiusMeters}m)
                  </span>
                )}
                {report.resolution.cvVerification && (
                  <span className="agent-badge" style={{ "--agent-color": report.resolution.cvVerification.sameScene && !report.resolution.cvVerification.identicalImage ? "#0f766e" : "#b45309" }}>
                    <Cpu size={12} /> ORB+RANSAC: {report.resolution.cvVerification.inliers} inliers ({Math.round((report.resolution.cvVerification.inlierRatio || 0) * 100)}%)
                  </span>
                )}
              </div>
            )}
          </>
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

function WalletView({ reports }) {
  const earnedReports = reports.filter((report) => ["Verified", "Assigned", "In Progress", "Resolved"].includes(report.status));
  const totalCoins = earnedReports.reduce((sum, report) => sum + (report.reward || 0), 0);
  return (
    <section className="wallet-screen">
      <div className="work-header">
        <div>
          <span className="eyebrow"><Wallet size={16} /> Civic wallet</span>
          <h1>{totalCoins} CVC</h1>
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
        {earnedReports.length === 0 && <p className="insight-empty">No verified rewards earned yet.</p>}
      </div>
    </section>
  );
}

function ReportModal({ onClose, onSubmit, city, initialCategory = "garbage" }) {
  const [form, setForm] = useState({
    title: "",
    category: initialCategory,
    city: city === "All Cities" ? "Delhi" : city,
    ward: "Ward 11",
    location: "Requesting GPS location...",
    severity: "Medium",
    image: "",
    latitude: null,
    longitude: null,
    gpsAccuracy: null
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
        const { latitude, longitude, accuracy } = position.coords;
        const fallback = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
        setForm((prev) => ({ ...prev, location: fallback, latitude, longitude, gpsAccuracy: Math.round(accuracy || 0) }));
        setLocationStatus(`GPS ready - ${fallback}${accuracy ? ` (±${Math.round(accuracy)}m)` : ""}`);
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
    sameLocation: true,
    latitude: null,
    longitude: null,
    gpsAccuracy: null
  });
  const [gpsStatus, setGpsStatus] = useState("Capturing authority GPS for Haversine check...");

  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsStatus("GPS not supported in this browser; using location text match.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setForm((prev) => ({
          ...prev,
          latitude,
          longitude,
          gpsAccuracy: Math.round(accuracy || 0)
        }));
        setGpsStatus(`Authority GPS captured: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}${accuracy ? ` (±${Math.round(accuracy)}m)` : ""}`);
      },
      () => {
        setGpsStatus("GPS permission denied; falling back to assigned location verification.");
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
          <label className="wide">Location<input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /><small>{gpsStatus}</small></label>
          <label className="check-row"><input type="checkbox" checked={form.sameLocation} onChange={(e) => setForm({ ...form, sameLocation: e.target.checked })} /> Same assigned location</label>
        </div>
        <div className="modal-note"><Bot size={17} /> Resolution Agent runs Haversine GPS distance + OpenCV ORB/RANSAC Homography before marking resolved.</div>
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
