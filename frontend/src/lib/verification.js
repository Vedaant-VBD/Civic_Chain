const noiseKeywords = ['game', 'screenshot', 'browser', 'chrome', 'firefox', 'dino', 'dinosaur', 'arcade', 'score', 'pixel', 'minecraft', 't-rex', 'joypad', 'controller', 'keyboard', 'mouse', 'youtube', 'tiktok'];

function computeColorMetrics(imageData) {
  const pixels = imageData.data;
  let total = 0;
  let lowContrastCount = 0;
  let blackWhiteCount = 0;
  let saturationSum = 0;

  const toSaturation = (r, g, b) => {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return max === 0 ? 0 : (max - min) / max;
  };

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i] / 255;
    const g = pixels[i + 1] / 255;
    const b = pixels[i + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = toSaturation(r, g, b);
    saturationSum += sat;
    total += 1;
    if (max - min < 0.1) lowContrastCount += 1;
    if (max < 0.15 || min > 0.85) blackWhiteCount += 1;
  }

  return {
    averageSaturation: saturationSum / total,
    lowContrastFraction: lowContrastCount / total,
    blackWhiteFraction: blackWhiteCount / total
  };
}

function getVerificationEndpoint() {
  if (typeof process !== 'undefined' && process.env?.VERIFICATION_API_URL) {
    return process.env.VERIFICATION_API_URL;
  }
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_VERIFICATION_API_URL) {
    return import.meta.env.VITE_VERIFICATION_API_URL;
  }
  return '/api/verify-report';
}

function getResolutionEndpoint() {
  if (typeof process !== 'undefined' && process.env?.RESOLUTION_API_URL) {
    return process.env.RESOLUTION_API_URL;
  }
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_RESOLUTION_API_URL) {
    return import.meta.env.VITE_RESOLUTION_API_URL;
  }
  return '/api/verify-resolution';
}

async function analyzeImageDataUrl(imageDataUrl) {
  if (typeof document === 'undefined' || !imageDataUrl) return { isPhotograph: true };

  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const loadPromise = new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });
    img.src = imageDataUrl;
    await loadPromise;

    const canvas = document.createElement('canvas');
    const size = 64;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, size, size);
    const imageData = ctx.getImageData(0, 0, size, size);
    const metrics = computeColorMetrics(imageData);
    const lowColor = metrics.averageSaturation < 0.12;
    const monochrome = metrics.blackWhiteFraction > 0.45;
    const lowContrast = metrics.lowContrastFraction > 0.35;

    return {
      isPhotograph: !(lowColor && monochrome) && !lowContrast,
      metrics
    };
  } catch {
    return { isPhotograph: true };
  }
}

export async function evaluateResolution(original, completion) {
  try {
    const response = await fetch(getResolutionEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ original, completion })
    });

    if (!response.ok) throw new Error('Backend resolution verification failed');
    return response.json();
  } catch {
    const hasImage = Boolean(completion.image && completion.image.trim().length > 20);
    const originalLocation = (original.location || '').toLowerCase();
    const completionLocation = (completion.location || '').toLowerCase();
    const locationMatches = originalLocation && completionLocation &&
      (completionLocation.includes(originalLocation) || originalLocation.includes(completionLocation));
    const note = (completion.note || '').toLowerCase();
    const saysResolved = ['cleared', 'clean', 'fixed', 'repaired', 'removed', 'resolved', 'done']
      .some((keyword) => note.includes(keyword)) || note.length >= 8;
    const approved = hasImage && (locationMatches || completion.sameLocation) && saysResolved;

    return {
      approved,
      status: approved ? 'Resolved' : 'Needs Review',
      confidence: approved ? 82 : 50,
      reason: approved
        ? 'Resolution was verified locally because the backend service was unavailable.'
        : 'Resolution could not be verified. Please upload a fresh image from the same location.'
    };
  }
}

export async function evaluateReport(payload) {
  const categoryBase = {
    garbage: 18,
    pothole: 24,
    traffic: 30,
    streetlight: 14,
    water: 22,
    pollution: 26
  }[payload.category] || 16;

  const severityBoost = payload.severity === 'High' ? 10 : payload.severity === 'Medium' ? 4 : 0;

  const title = (payload.title || '').toLowerCase();
  const category = (payload.category || '').toLowerCase();
  const hasImage = Boolean(payload.image && payload.image.trim().length > 20);
  const hasNoiseLabel = noiseKeywords.some((keyword) => title.includes(keyword));

  if (hasNoiseLabel) {
    return {
      status: 'Declined',
      confidence: 44,
      reward: 0,
      approved: false,
      reason: 'The report title contains unrelated content and is not a valid civic issue description.',
      predictedCategory: category || 'unknown',
      categoryBase,
      severityBoost
    };
  }

  if (hasImage) {
    const analysis = await analyzeImageDataUrl(payload.image);
    if (!analysis.isPhotograph) {
      return {
        status: 'Declined',
        confidence: 42,
        reward: 0,
        approved: false,
        reason: 'The uploaded image appears to be a screenshot or graphic rather than a real civic issue photograph.',
        predictedCategory: category || 'unknown',
        categoryBase,
        severityBoost
      };
    }
  }

  try {
    const response = await fetch(getVerificationEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error('Backend verification failed');
    }

    const result = await response.json();
    return {
      status: result.status,
      confidence: result.confidence,
      reward: result.reward || 0,
      approved: result.approved,
      reason: result.reason,
      predictedCategory: result.predictedCategory,
      categoryBase,
      severityBoost
    };
  } catch (error) {
    const categoryKeywords = {
      garbage: ['garbage', 'trash', 'litter', 'dump', 'waste', 'bin', 'rubbish'],
      pothole: ['pothole', 'crack', 'road', 'surface', 'hole', 'bump', 'asphalt'],
      traffic: ['traffic', 'helmet', 'violation', 'signal', 'lane', 'vehicle'],
      streetlight: ['streetlight', 'light', 'lamp', 'pole', 'dark'],
      water: ['water', 'leak', 'drain', 'pipe', 'sewage'],
      pollution: ['pollution', 'smoke', 'air', 'plastic', 'spill', 'emission']
    };

    const titleScores = Object.fromEntries(
      Object.entries(categoryKeywords).map(([key, keywords]) => [
        key,
        keywords.reduce((count, keyword) => count + (title.includes(keyword) ? 1 : 0), 0)
      ])
    );

    const bestTitleCategory = Object.entries(titleScores).reduce((best, [key, score]) => {
      if (score > best.score) return { key, score };
      return best;
    }, { key: 'unknown', score: 0 });

    const selectedCategoryScore = titleScores[category] || 0;
    const strongTitleMismatch = category && category !== bestTitleCategory.key && bestTitleCategory.score >= 2;
    const hasCategoryEvidence = category && (selectedCategoryScore >= 1 || bestTitleCategory.key === category);
    const fallbackApproved = hasImage && hasCategoryEvidence && !strongTitleMismatch && Boolean(title.trim().length >= 6);

    return {
      status: fallbackApproved ? 'Verified' : 'Declined',
      confidence: fallbackApproved ? 82 : 60,
      reward: fallbackApproved ? categoryBase + severityBoost + 8 : 0,
      approved: fallbackApproved,
      reason: fallbackApproved
        ? 'Verification used a local fallback because the backend service was unavailable.'
        : !category
          ? 'Please select a valid category for the report.'
          : !hasCategoryEvidence
            ? `The title does not contain enough evidence for the selected category (${category}). Please describe the issue clearly.`
            : 'The backend verification service is unavailable. Please try again later.',
      predictedCategory: category || bestTitleCategory.key,
      categoryBase,
      severityBoost
    };
  }
}
