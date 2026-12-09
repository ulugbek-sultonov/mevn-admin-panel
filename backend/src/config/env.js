// The only place that reads process.env. npm scripts load .env with
// `node --env-file`; in production the variables come from the environment.
const required = [
  "DB_URL",
  "CLIENT_URL",
  "JWT_ACCESS_SECRET_KEY",
  "JWT_REFRESH_SECRET_KEY",
  "APPWRITE_ENDPOINT",
  "APPWRITE_PROJECT_ID",
  "APPWRITE_BUCKET_ID",
  "APPWRITE_API_KEY",
];
// In production a missing mailer must fail loudly instead of printing reset links to the log.
if (process.env.NODE_ENV === "production") required.push("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD");

const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(", ")}. See .env.example.`);
  process.exit(1);
}

const env = process.env;

export default Object.freeze({
  port: Number(env.PORT) || 8080,
  isProd: env.NODE_ENV === "production",
  dbUrl: env.DB_URL,
  clientUrl: env.CLIENT_URL,
  jwt: Object.freeze({
    accessSecret: env.JWT_ACCESS_SECRET_KEY,
    refreshSecret: env.JWT_REFRESH_SECRET_KEY,
  }),
  appwrite: Object.freeze({
    endpoint: env.APPWRITE_ENDPOINT,
    projectId: env.APPWRITE_PROJECT_ID,
    bucketId: env.APPWRITE_BUCKET_ID,
    apiKey: env.APPWRITE_API_KEY,
  }),
  // Optional outside production: without SMTP_HOST the mailer prints messages to the console.
  smtp: Object.freeze({
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT) || 587,
    user: env.SMTP_USER,
    password: env.SMTP_PASSWORD,
  }),
});
