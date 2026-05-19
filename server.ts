import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Proxy to Fal.ai
  app.post("/api/generate", async (req, res) => {
    const { image_url, video_url } = req.body;
    const FAL_AI_KEY = process.env.FAL_AI_KEY;

    if (!FAL_AI_KEY) {
      return res.status(500).json({ error: "FAL_AI_KEY not configured" });
    }

    try {
      const response = await fetch("https://queue.fal.run/fal-ai/kling/v1/image-to-video/motion-template", {
        method: "POST",
        headers: {
          "Authorization": `Key ${FAL_AI_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          image_url,
          video_url,
        }),
      });

      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      console.error("Fal.ai Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/status/:requestId", async (req, res) => {
    const { requestId } = req.params;
    const FAL_AI_KEY = process.env.FAL_AI_KEY;

    if (!FAL_AI_KEY) {
      return res.status(500).json({ error: "FAL_AI_KEY not configured" });
    }

    try {
      // Fal.ai status check endpoint
      const response = await fetch(`https://queue.fal.run/fal-ai/kling/v1/image-to-video/motion-template/requests/${requestId}`, {
        method: "GET",
        headers: {
          "Authorization": `Key ${FAL_AI_KEY}`,
        },
      });

      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      console.error("Status check error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
