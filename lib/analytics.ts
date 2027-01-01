// A GA4 measurement ID is public; keep it in source so static deployments
// continue to measure traffic without a build-time environment setting.
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "G-ZYLWB0WJF9";
