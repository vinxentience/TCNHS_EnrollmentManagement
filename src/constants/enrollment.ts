
export const ENROLLMENT_LIMITS = {
  total: { morning: 400, afternoon: 400, total: 800 },
  pathways: {
    'Business and Entrepreneurship': { morning: 100, afternoon: 100, total: 200 },
    'Engineering': { morning: 100, afternoon: 100, total: 200 },
    'Health Sciences': { morning: 100, afternoon: 100, total: 200 },
    'Sports Sciences': { morning: 50, afternoon: 0, total: 50 },
    'Social Sciences': { morning: 50, afternoon: 100, total: 150 }
  }
};

export type PathwayKey = keyof typeof ENROLLMENT_LIMITS.pathways;
