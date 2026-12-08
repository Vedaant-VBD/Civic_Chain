import { evaluateGpsProximity } from "./algorithms.js";

export const categoryKeywords = {
  garbage: ["garbage", "trash", "litter", "dump", "waste", "bin", "rubbish", "debris"],
  pothole: ["pothole", "crack", "hole", "sinkhole", "bump", "cavity", "pavement", "asphalt", "road"],
  traffic: ["traffic", "helmet", "violation", "signal", "lane", "vehicle", "parking", "speed", "crosswalk"],
  streetlight: ["streetlight", "light", "lamp", "pole", "dark", "bulb"],
  water: ["water", "leak", "drain", "pipe", "sewage", "overflow", "flood"],
  pollution: ["pollution", "smoke", "air", "plastic", "spill", "emission", "chemical"]
};

const noiseKeywords = [
  "game",
  "screenshot",
  "screen",
  "browser",
  "chrome",
  "firefox",
  "dino",
  "dinosaur",
  "arcade",
  "score",
  "pixel",
  "minecraft",
  "youtube",
  "tiktok",
  "keyboard",
  "mouse"
];

const resolutionKeywords = ["cleared", "clean", "fixed", "repaired", "removed", "resolved", "restored", "done"];
const validImagePrefixes = ["data:image/", "http://", "https://"];

function normalizeText(text) {
  return (text || "").toLowerCase().trim();
}

function scoreText(text, keywords) {
  return keywords.reduce((sum, term) => sum + (text.includes(term) ? 1 : 0), 0);
}

function hasValidImageEvidence(image) {
  return Boolean(
    image &&
    typeof image === "string" &&
    image.length > 20 &&
    validImagePrefixes.some((prefix) => image.startsWith(prefix))
  );
}

export function classifyIssue(title) {
  const normalizedTitle = normalizeText(title);
  const scores = Object.fromEntries(
    Object.entries(categoryKeywords).map(([key, keywords]) => [key, scoreText(normalizedTitle, keywords)])
  );

  const bestTitleCategory = Object.entries(scores).reduce((best, [key, score]) => {
    if (score > best.score) return { key, score };
    return best;
  }, { key: "unknown", score: 0 });

  return {
    normalizedTitle,
    scores,
    titleCategory: bestTitleCategory.key,
    titleScore: bestTitleCategory.score,
    noiseScore: scoreText(normalizedTitle, noiseKeywords)
  };
}

export function verifyInitialReport({ title, category, severity, image }) {
  const imageEvidence = hasValidImageEvidence(image);
  const normalizedCategory = normalizeText(category);
  const { titleCategory, titleScore, scores, noiseScore, normalizedTitle } = classifyIssue(title);
  const isValidCategory = Object.keys(categoryKeywords).includes(normalizedCategory);
  const selectedCategoryScore = scores[normalizedCategory] || 0;
  const hasCategoryEvidence = isValidCategory && selectedCategoryScore >= 1;
  const strongTitleMismatch = isValidCategory && titleCategory !== normalizedCategory && titleScore >= 2 && selectedCategoryScore < titleScore;
  const titleIsLongEnough = Boolean(title && title.trim().length >= 6);
  const isNoisy = noiseScore >= 1;
  const approved = imageEvidence && !isNoisy && titleIsLongEnough && hasCategoryEvidence && !strongTitleMismatch;

  const reason = approved
    ? "Image and issue description were validated by the civic classifier."
    : !imageEvidence
      ? "The upload does not contain sufficient image evidence."
      : !isValidCategory
        ? "The chosen category is not recognized. Please select a valid issue type."
        : isNoisy
          ? "The title contains unrelated content. Please describe the civic issue clearly."
          : strongTitleMismatch
            ? `The title suggests ${titleCategory}, but the selected category is ${normalizedCategory}.`
            : !hasCategoryEvidence
              ? `The title does not contain enough evidence for ${normalizedCategory}.`
              : "The submission is not strong enough for validation.";

  return {
    approved,
    predictedCategory: isValidCategory ? normalizedCategory : titleCategory,
    confidence: approved ? 92 : 62,
    status: approved ? "Verified" : "Declined",
    reward: approved ? 28 + (severity === "High" ? 10 : severity === "Medium" ? 4 : 0) : 0,
    reason,
    diagnostics: { normalizedCategory, titleCategory, titleScore, scores, noiseScore, imageEvidence, normalizedTitle }
  };
}

export function verifyResolution({ original = {}, completion = {} }) {
  const imageEvidence = hasValidImageEvidence(completion.image);
  const originalLocation = normalizeText(original.location);
  const completionLocation = normalizeText(completion.location);
  const locationMatches = Boolean(
    originalLocation &&
    completionLocation &&
    (completionLocation.includes(originalLocation) || originalLocation.includes(completionLocation))
  );
  const geo = evaluateGpsProximity(original, completion, 150);
  const gpsFailed = geo.available && geo.withinTolerance === false;
  const gpsPassed = geo.available && geo.withinTolerance === true;
  const locationValid = gpsPassed || (!gpsFailed && (locationMatches || Boolean(completion.sameLocation)));

  const categoryMatches = normalizeText(original.category) === normalizeText(completion.category || original.category);
  const note = normalizeText(completion.note);
  const saysResolved = scoreText(note, resolutionKeywords) >= 1 || note.length >= 8;
  const approved = imageEvidence && categoryMatches && locationValid && saysResolved;

  return {
    approved,
    status: approved ? "Resolved" : "Needs Review",
    confidence: approved ? (gpsPassed ? 92 : 88) : 54,
    geoVerification: geo.available ? geo : null,
    reason: approved
      ? gpsPassed
        ? `Completion evidence verified via Haversine GPS proximity (${geo.distanceMeters}m) and indicates the problem was cleared.`
        : "Completion evidence matches the assigned issue location and indicates the problem was cleared."
      : !imageEvidence
        ? "Completion requires a fresh image from the authority."
        : gpsFailed
          ? `Completion GPS coordinates are ${geo.distanceMeters}m from the reported issue (allowed ≤ ${geo.allowedRadiusMeters}m).`
          : !categoryMatches
            ? "The completion evidence does not match the assigned issue category."
            : !locationValid
              ? "The completion evidence does not appear to be from the assigned location."
              : "The completion note does not clearly indicate the issue was resolved."
  };
}
