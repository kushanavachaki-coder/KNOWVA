// Vercel compiles this file as a serverless function. Import the server bundle
// produced by the project build instead of the TypeScript source file, which
// Vercel's function output does not reliably include in the runtime package.
import serverModule from "../dist/server.cjs";

const app = (serverModule as any).default ?? serverModule;

export default app;
