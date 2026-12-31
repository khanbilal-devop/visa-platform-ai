import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// On Vercel, every file in the api folder becomes its own function. Here on our own computer
// there is no Vercel, so this small plugin answers /api/... calls with the very same files.
function localApi(mode) {
  return {
    name: "local-api",
    configureServer(server) {
      // The functions read their settings (MONGODB_URI, GEMINI_API_KEY) from the environment,
      // as they do on Vercel. Here we fill it from the .env files in this folder.
      for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ""))) {
        process.env[key] ??= value;
      }
      server.middlewares.use(async (request, response, next) => {
        const path = (request.url ?? "").split("?")[0];
        if (!path.startsWith("/api/") || path.split("/")[2]?.startsWith("_")) return next();
        try {
          const { default: handler } = await server.ssrLoadModule(`${path}.js`);
          // Give the request and response the same helpers Vercel gives them.
          const chunks = [];
          for await (const chunk of request) chunks.push(chunk);
          const text = Buffer.concat(chunks).toString();
          try {
            request.body = text ? JSON.parse(text) : undefined;
          } catch {
            response.statusCode = 400;
            return response.end("Bad JSON");
          }
          response.status = (code) => {
            response.statusCode = code;
            return response;
          };
          response.json = (data) => {
            response.setHeader("Content-Type", "application/json");
            response.end(JSON.stringify(data));
            return response;
          };
          await handler(request, response);
        } catch (error) {
          console.error(error);
          response.statusCode = 500;
          response.end("Server error");
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localApi(mode)],
}));
