// POST /api/comments
// Saves a comment about one job in the poster's "comment" field. The field is null until the first
// comment. A new comment goes under the ones already there, so none is lost.
// The page sends { poster_id, job_index, text }.
import { posters } from "./_db.js";
import { checkJobRef, findJob } from "./_jobs.js";

const MAX_TEXT = 2000; // one comment
const MAX_ALL = 10000; // everything in the field (the database checks this too)

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Use POST." });
  }

  const { poster_id: posterId, job_index: index, text } = request.body ?? {};
  const comment = typeof text === "string" ? text.trim() : "";
  if (checkJobRef(posterId, index) < 0 || comment === "" || comment.length > MAX_TEXT) {
    return response.status(400).json({ error: `Send poster_id, job_index and a comment of 1 to ${MAX_TEXT} letters.` });
  }

  try {
    if (!(await findJob(posterId, index))) return response.status(404).json({ error: "We could not find that job." });

    // MongoDB adds the comment under the old one by itself, so two people writing at the same
    // moment cannot cancel each other out. It does nothing if the field would get too long.
    const old = { $ifNull: ["$comment", ""] };
    const result = await (await posters()).updateOne(
      { poster_id: posterId, $expr: { $lte: [{ $add: [{ $strLenCP: old }, comment.length + 2] }, MAX_ALL] } },
      [{ $set: { comment: { $cond: [{ $eq: [{ $strLenCP: old }, 0] }, comment, { $concat: ["$comment", "\n\n", comment] }] } } }],
    );
    if (result.matchedCount === 0) return response.status(400).json({ error: "The comment box for this poster is full." });
    return response.status(200).json({ saved: true });
  } catch (error) {
    console.error("Saving a comment failed:", error?.message ?? error);
    return response.status(500).json({ error: "Could not save the comment." });
  }
}
