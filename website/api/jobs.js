// GET /api/jobs?category=white collar   (or "blue collar")
// Lists the jobs of that kind from every poster we have read. One poster can have more than one
// job, and each job has its own category, so we list jobs and not posters.
import { posters } from "./_db.js";

const CATEGORIES = ["white collar", "blue collar"]; // the two values the AI can give

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Use GET." });
  }

  const category = new URL(request.url, "http://localhost").searchParams.get("category");
  if (!CATEGORIES.includes(category)) {
    return response.status(400).json({ error: `category must be "white collar" or "blue collar".` });
  }

  try {
    const collection = await posters();
    const jobs = await collection
      .aggregate([
        { $match: { "poster_details.jobs.category": category } }, // posters with at least one such job
        // one row for each job, and where that job sits in its poster (the page needs it to open the job)
        { $unwind: { path: "$poster_details.jobs", includeArrayIndex: "job_index" } },
        { $match: { "poster_details.jobs.category": category } }, // keep only the jobs of that kind
        { $sort: { _id: 1 } }, // in the order the posters were saved
        { $project: { _id: 0, poster_id: 1, poster_name: 1, job_index: 1, job_title: "$poster_details.jobs.job_title" } },
      ])
      .toArray();
    response.setHeader("Cache-Control", "no-store"); // always the latest list
    return response.status(200).json({ category, jobs });
  } catch (error) {
    console.error("Listing jobs failed:", error?.message ?? error);
    return response.status(500).json({ error: "Could not load the jobs." });
  }
}
