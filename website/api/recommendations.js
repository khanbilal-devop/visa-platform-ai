// POST /api/recommendations
// Saves the changes a person recommends for one job. The job in poster_details is NOT changed.
// The changes go into the poster's "recommended_details": a copy of poster_details with the
// recommended values in place. It is null until the first recommendation. After that, every new
// recommendation is added to the same copy.
//
// The page sends { poster_id, job_index, changes: [{ path, to }, ...] }. The path is the field,
// like "compensation.salary", and "to" is the value the person wants.
import SCHEMA from "./_poster-schema.js";
import { posters } from "./_db.js";
import { checkJobRef } from "./_jobs.js";

const MAX_CHANGES = 60;
const MAX_TEXT = 2000;
const MAX_LIST = 50;

// Every field of a job that can be changed, found from the schema, so this list never goes out
// of date. "visa_check" is only a helper for the AI and is not part of the saved job.
function fieldsOf(node, prefix = "", found = {}) {
  for (const [key, field] of Object.entries(node.properties)) {
    if (key === "visa_check") continue;
    const target = field.$ref ? SCHEMA.$defs[field.$ref.split("/").pop()] : field;
    if (target.type === "object") fieldsOf(target, `${prefix}${key}.`, found);
    else found[prefix + key] = { list: target.type === "array", options: target.enum ?? (target.const ? [target.const] : null) };
  }
  return found;
}
const FIELDS = fieldsOf(SCHEMA.$defs.Job);
FIELDS.quantity = { list: false, options: null }; // blue collar jobs call "positions" this

// Puts a value into a job, at the path. For example "compensation.salary".
function setAt(job, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  const parent = keys.reduce((object, key) => (object[key] ??= {}), job);
  parent[last] = value;
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Use POST." });
  }

  const { poster_id: posterId, job_index: index, changes } = request.body ?? {};
  if (checkJobRef(posterId, index) < 0 || !Array.isArray(changes) || changes.length === 0 || changes.length > MAX_CHANGES) {
    return response.status(400).json({ error: "Send poster_id, job_index and at least one change." });
  }
  const seen = new Set();
  for (const change of changes) {
    const field = FIELDS[change?.path];
    const value = change?.to;
    const textOk = (text) => typeof text === "string" && text.length <= MAX_TEXT;
    const valueOk = field && (field.list
      ? Array.isArray(value) && value.length <= MAX_LIST && value.every(textOk)
      : textOk(value) && (!field.options || field.options.includes(value)));
    if (!valueOk || seen.has(change.path)) {
      return response.status(400).json({ error: "One of the changes is not allowed." });
    }
    seen.add(change.path);
  }

  try {
    const collection = await posters();
    const poster = await collection.findOne(
      { poster_id: posterId },
      { projection: { _id: 0, poster_details: 1, recommended_details: 1 } },
    );
    if (!poster?.poster_details?.jobs?.[index]) {
      return response.status(404).json({ error: "We could not find that job." });
    }

    // Start from the recommendations we already have. If there are none yet, start from a copy of
    // the details the AI gave. (The copy comes from the database, so changing it changes nothing there.)
    let draft = poster.recommended_details;
    if (!draft?.jobs?.[index]) draft = structuredClone(poster.poster_details);
    for (const { path, to } of changes) setAt(draft.jobs[index], path, to);

    await collection.updateOne({ poster_id: posterId }, { $set: { recommended_details: draft } });
    return response.status(200).json({ saved: changes.length });
  } catch (error) {
    console.error("Saving recommendations failed:", error?.message ?? error);
    return response.status(500).json({ error: "Could not save the changes." });
  }
}
