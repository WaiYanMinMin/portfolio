import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { pathToFileURL } from "url";

function localChatApi(apiKey) {
  return {
    name: "local-chat-api",
    configureServer(server) {
      server.middlewares.use("/api/chat", async (req, res, next) => {
        if (req.method === "OPTIONS") {
          res.statusCode = 204;
          res.end();
          return;
        }

        if (req.method !== "POST") {
          next();
          return;
        }

        try {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");

          const moduleUrl = `${pathToFileURL(path.resolve("./api/chatHandler.js")).href}?t=${Date.now()}`;
          const { runChat } = await import(moduleUrl);
          const result = await runChat({
            apiKey,
            messages: body.messages,
          });

          res.statusCode = result.status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(result.body));
        } catch (error) {
          console.error("Local chat API error:", error);
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "Something went wrong. Please try again." }));
        }
      });
    },
  };
}

// Vite configuration - this sets up the build tool
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react(), tailwindcss(), localChatApi(env.GROQ_API_KEY)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"), // Allows using @/ instead of ../../ in imports
      },
    },
  };
});


