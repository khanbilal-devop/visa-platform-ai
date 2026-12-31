// Finds one job on one poster. A helper for the functions that work on a job.
import { posters } from "./_db.js";

export async function findJob(posterId, index) {
  // $slice makes MongoDB send back only the one job we want, not the whole list.
  const poster = await (await posters()).findOne(
    { poster_id: posterId },
    { projection: { _id: 0, "poster_details.jobs": { $slice: [index, 1] } } },
  );
  return poster?.poster_details?.jobs?.[0] ?? null;
}

// Checks the poster id and the job number that the page sends. Gives back the number, or -1.
export function checkJobRef(posterId, index) {
  const ok = typeof posterId === "string" && /^[0-9a-f]{64}$/.test(posterId) && Number.isInteger(index);
  return ok && index >= 0 && index <= 99 ? index : -1;
}
