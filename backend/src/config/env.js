// The only place that reads process.env. npm scripts load .env with
// `node --env-file`; in production the variables come from the environment.
const required = [
  "DB_URL",
  "CLIENT_URL",
  "JWT_ACCESS_SECRET_KEY",
  "APPWRITE_ENDPOINT",
  "APPWRITE_PROJECT_ID",
  "APPWRITE_BUCKET_ID",
  "APPWRITE_API_KEY",
];

const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(", ")}. See .env.example.`);
  process.exit(1);
}

const env = process.env;

export default Object.freeze({
  port: Number(env.PORT) || 8080,
  // Behind Vercel (or any proxy) the client IP is in X-Forwarded-For; rate limits need it.
  trustProxy: Boolean(env.VERCEL) || env.TRUST_PROXY === "1",
  isProd: env.NODE_ENV === "production",
  dbUrl: env.DB_URL,
  clientUrl: env.CLIENT_URL,
  jwt: Object.freeze({accessSecret: env.JWT_ACCESS_SECRET_KEY}),
  appwrite: Object.freeze({
    endpoint: env.APPWRITE_ENDPOINT,
    projectId: env.APPWRITE_PROJECT_ID,
    bucketId: env.APPWRITE_BUCKET_ID,
    apiKey: env.APPWRITE_API_KEY,
  }),
  // Optional. Without SMTP_HOST mails are printed to the console in development; in
  // production password reset answers 503 (reset links must never land in a log).
  smtp: Object.freeze({
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT) || 587,
    user: env.SMTP_USER,
    password: env.SMTP_PASSWORD,
  }),
  // Public demo (portfolio): an account anyone may sign in with, and a daily data reset.
  demo: Object.freeze({
    email: env.DEMO_EMAIL,
    password: env.DEMO_PASSWORD,
    // Vercel Cron sends it as "Authorization: Bearer <CRON_SECRET>".
    cronSecret: env.CRON_SECRET,
  }),
});
