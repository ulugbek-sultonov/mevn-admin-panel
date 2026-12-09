// Vercel serverless function: vercel.json rewrites every /api/* request here.
// The code lives in backend/ so its imports resolve against backend/node_modules.
export {default} from "../backend/src/serverless.js";
