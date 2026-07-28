import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';

export const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const categoryKeywords = {
  garbage: [
    { term: 'garbage' },
    { term: 'trash' },
    { term: 'litter' },
    { term: 'dump' },
    { term: 'waste' },
    { term: 'bin' },
    { term: 'rubbish' }
  ],
  pothole: [
    { term: 'pothole' },
    { term: 'crack' },
    { term: 'hole' },
    { term: 'sinkhole' },
    { term: 'bump' },
    { term: 'cavity' },
    { term: 'pavement' },
    { term: 'asphalt' },
    { term: 'roadwork' },
    { term: 'damage', weight: 0.7 },
    { term: 'surface', weight: 0.6 },
    { term: 'road', weight: 0.3 }
  ],
  traffic: [
    { term: 'traffic' },
    { term: 'helmet' },
    { term: 'violation' },
    { term: 'signal' },
    { term: 'lane' },
    { term: 'vehicle' },
    { term: 'parking' },
    { term: 'speed' },
    { term: 'jaywalk' },
    { term: 'crosswalk' },
    { term: 'road', weight: 0.3 }
  ],
  streetlight: [
    { term: 'streetlight' },
    { term: 'light', weight: 0.4 },
    { term: 'lamp' },
    { term: 'pole' },
    { term: 'dark' },
    { term: 'bulb' },
    { term: 'luminaire' }
  ],
  water: [
    { term: 'water' },
    { term: 'leak' },
    { term: 'drain' },
    { term: 'pipe' },
    { term: 'sewage' },
    { term: 'overflow' },
    { term: 'flood' }
  ],
  pollution: [
    { term: 'pollution' },
    { term: 'smoke' },
    { term: 'air' },
    { term: 'plastic' },
    { term: 'spill' },
    { term: 'emission' },
    { term: 'wastewater' },
    { term: 'chemical' }
  ]
};

const noiseKeywords = ['game', 'screenshot', 'screen', 'browser', 'chrome', 'firefox', 'dino', 'dinosaur', 'arcade', 'score', 'pixel', 'minecraft', 't-rex', 'joypad', 'controller', 'keyboard', 'mouse', 'youtube', 'tiktok', 'highscore', 'pixelated', 'arcade', 'notification'];
const validImagePrefixes = ['data:image/', 'http://', 'https://'];

function normalizeText(text) {
  return (text || '').toLowerCase().trim();
}

function scoreText(text, keywords) {
  return keywords.reduce((sum, keywordEntry) => {
    const entry = typeof keywordEntry === 'string' ? { term: keywordEntry, weight: 1 } : { weight: 1, ...keywordEntry };
    return sum + (text.includes(entry.term) ? entry.weight : 0);
  }, 0);
}

function classifyIssue(title) {
  const normalizedTitle = normalizeText(title);

  const scores = Object.fromEntries(
    Object.entries(categoryKeywords).map(([key, keywords]) => [key, scoreText(normalizedTitle, keywords)])
  );

  const bestTitleCategory = Object.entries(scores).reduce((best, [key, score]) => {
    if (score > best.score) {
      return { key, score };
    }
    return best;
  }, { key: 'unknown', score: 0 });

  const noiseScore = scoreText(normalizedTitle, noiseKeywords);

  return { titleCategory: bestTitleCategory.key, titleScore: bestTitleCategory.score, scores, noiseScore, normalizedTitle };
}

function hasValidImageEvidence(image) {
  return Boolean(
    image &&
    typeof image === 'string' &&
    image.length > 20 &&
    validImagePrefixes.some((prefix) => image.startsWith(prefix))
  );
}

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'civicchain-verifier',
    endpoint: '/api/verify-report'
  });
});

app.post('/api/verify-report', (req, res) => {
  const { title, category, severity, image } = req.body || {};
  const imageEvidence = hasValidImageEvidence(image);
  const normalizedCategory = normalizeText(category);
  const { titleCategory, titleScore, scores, noiseScore, normalizedTitle } = classifyIssue(title);
  const isValidCategory = Object.keys(categoryKeywords).includes(normalizedCategory);

  const selectedCategoryScore = scores[normalizedCategory] || 0;
  const hasCategoryEvidence = isValidCategory && selectedCategoryScore >= 1;
  const isNoisy = noiseScore >= 1 || /screenshot|screen|game|arcade|browser|chrome|firefox|dino|dinosaur|youtube|tiktok/i.test(normalizedTitle);
  const strongTitleMismatch = isValidCategory && titleCategory !== normalizedCategory && titleScore >= 2 && selectedCategoryScore < titleScore;
  const titleIsLongEnough = Boolean(title && title.trim().length >= 6);
  const approved = imageEvidence && !isNoisy && titleIsLongEnough && hasCategoryEvidence && !strongTitleMismatch;

  console.log(JSON.stringify({
    title,
    category,
    normalizedCategory,
    titleCategory,
    titleScore,
    scores,
    noiseScore,
    imageEvidence,
    isValidCategory,
    hasCategoryEvidence,
    strongTitleMismatch,
    isNoisy,
    approved
  }));

  const reason = approved
    ? 'Image and issue description were validated by the backend classifier.'
    : !imageEvidence
      ? 'The upload does not contain sufficient image evidence.'
      : !isValidCategory
        ? 'The chosen category is not recognized. Please select a valid issue type.'
        : isNoisy
          ? 'The title contains unrelated content. Please describe the civic issue clearly.'
          : strongTitleMismatch
            ? `The title suggests a different issue type (${titleCategory}) than the selected category (${normalizedCategory}). Please correct the category or title.`
            : !hasCategoryEvidence
              ? `The title does not contain enough evidence for the selected category (${normalizedCategory}). Please describe the issue clearly.`
              : 'The submission is not strong enough for validation.';

  res.json({
    approved,
    predictedCategory: isValidCategory ? normalizedCategory : titleCategory,
    confidence: approved ? 92 : 68,
    status: approved ? 'Verified' : 'Declined',
    reward: approved ? 28 + (severity === 'High' ? 10 : severity === 'Medium' ? 4 : 0) : 0,
    reason
  });
});

const port = process.env.PORT || 4000;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  app.listen(port, () => {
    console.log(`Backend AI service running on http://localhost:${port}`);
  });
}
