// POST /api/posters
// Saves one record for each poster: poster_id is the checksum, poster_name is the file name, and
// poster_details starts empty, and model_name, recommended_details and comment start as null. A poster that
// is already saved is left as it is, and we tell the page which ones those were. The page can send "replace" with the ids of posters the user
// chose to upload again. Those records are written again from the start.
import { posters } from "./_db.js";

const MAX_POSTERS = 20;
const CHECKSUM = /^[0-9a-f]{64}$/; // SHA-256, as 64 letters and digits
const NAME = /^.{1,255}\.(jpe?g|png|webp)$/i; // the same file types the page allows

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Use POST." });
  }

  // The page sends { posters: [{ poster_id, poster_name }, ...], replace: [poster_id, ...] }.
  const list = request.body?.posters;
  if (!Array.isArray(list) || list.length === 0 || list.length > MAX_POSTERS) {
    return response.status(400).json({ error: `Send between 1 and ${MAX_POSTERS} posters.` });
  }
  const seen = new Set();
  const unique = [];
  for (const item of list) {
    const id = item?.poster_id;
    const name = item?.poster_name;
    if (typeof id !== "string" || !CHECKSUM.test(id) || typeof name !== "string" || !NAME.test(name)) {
      return response.status(400).json({ error: "A poster has a bad id or name." });
    }
    if (!seen.has(id)) {
      seen.add(id);
      unique.push({ poster_id: id, poster_name: name });
    }
  }

  const replace = new Set(Array.isArray(request.body?.replace) ? request.body.replace : []);

  try {
    const collection = await posters();
    const ids = unique.map((poster) => poster.poster_id);
    const found = await collection.find({ poster_id: { $in: ids } }, { projection: { poster_id: 1 } }).toArray();
    const saved = new Set(found.map((record) => record.poster_id));

    // A poster that is already saved is only written again when the user asked for that.
    // Every other poster is "inserted only if this id is not there yet", so even two calls at the
    // same moment cannot make a second copy.
    const result = await collection.bulkWrite(
      unique.map((poster) => ({
        updateOne: {
          filter: { poster_id: poster.poster_id },
          update: replace.has(poster.poster_id)
            ? // Saved again on purpose: the details start over, so the changes people recommended for
              // the old reading no longer fit and are cleared. The comments stay.
              { $set: { poster_name: poster.poster_name, poster_details: {}, model_name: null, recommended_details: null }, $setOnInsert: { comment: null } }
            : { $setOnInsert: { ...poster, poster_details: {}, model_name: null, recommended_details: null, comment: null } },
          upsert: true,
        },
      })),
      { ordered: false },
    );
    const existing = ids.filter((id) => saved.has(id) && !replace.has(id));
    return response.status(200).json({
      saved: result.upsertedCount,
      replaced: ids.filter((id) => saved.has(id) && replace.has(id)).length,
      existing, // the ids that were already there and were left alone
    });
  } catch (error) {
    console.error("Saving posters failed:", error);
    return response.status(500).json({ error: "Could not save the posters." });
  }
}
