// GET /api/poster-image?poster_id=<checksum>
// Gives back the picture of one poster, so the job page can show it.
import { database } from "./_db.js";

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Use GET." });
  }

  const id = new URL(request.url, "http://localhost").searchParams.get("poster_id") ?? "";
  if (!/^[0-9a-f]{64}$/.test(id)) return response.status(400).json({ error: "Send poster_id." });

  try {
    const db = await database();
    const image = await db.collection("poster_images").findOne({ poster_id: id });
    if (!image) return response.status(404).json({ error: "We have no picture for that poster." });
    const bytes = Buffer.from(image.data.buffer);
    response.statusCode = 200;
    response.setHeader("Content-Type", image.mime_type);
    response.setHeader("Content-Length", bytes.length);
    // The id is the checksum of the picture, so one id is always the same picture. The browser
    // can keep it for good.
    response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    return response.end(bytes);
  } catch (error) {
    console.error("Loading a picture failed:", error?.message ?? error);
    return response.status(500).json({ error: "Could not load the picture." });
  }
}
