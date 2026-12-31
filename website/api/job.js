// GET /api/job?poster_id=<checksum>&index=<number>
// Gives all the details of one job. A poster can hold more than one job, so the index says which
// one: 0 is the first job on the poster, 1 the second, and so on.
//
// If people have recommended changes for the job (recommended_details), we give that version.
// If not, we give the job as the AI read it (poster_details). We also give the AI's version next
// to the recommended one, so the page can show what was changed, and the poster's comment.
import { posters } from "./_db.js";

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Use GET." });
  }

  const query = new URL(request.url, "http://localhost").searchParams;
  const id = query.get("poster_id") ?? "";
  const index = Number(query.get("index"));
  if (!/^[0-9a-f]{64}$/.test(id) || !Number.isInteger(index) || index < 0 || index > 99) {
    return response.status(400).json({ error: "Send poster_id and index." });
  }

  try {
    const collection = await posters();
    // $slice makes MongoDB send back only the one job we want, not the whole list.
    const one = { $slice: [index, 1] };
    const poster = await collection.findOne(
      { poster_id: id },
      { projection: { _id: 0, poster_name: 1, comment: 1, "poster_details.jobs": one, "recommended_details.jobs": one } },
    );
    const original = poster?.poster_details?.jobs?.[0];
    if (!original) return response.status(404).json({ error: "We could not find that job." });
    const recommended = poster.recommended_details?.jobs?.[0];
    response.setHeader("Cache-Control", "no-store");
    return response.status(200).json({
      poster_name: poster.poster_name,
      job: recommended ?? original, // the recommended version if there is one
      original: recommended ? original : null, // the AI's version, only when it differs from what we show
      comment: poster.comment ?? null,
    });
  } catch (error) {
    console.error("Loading a job failed:", error?.message ?? error);
    return response.status(500).json({ error: "Could not load the job." });
  }
}
