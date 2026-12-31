import { useRef, useState } from "react";
import { jobPath } from "../usePage.js";

// The two kinds of job, as the AI writes them, and the name we show for each.
const KINDS = [
  { category: "white collar", label: "White collar" },
  { category: "blue collar", label: "Blue collar" },
];

// The "Uploaded posters" page. Two links: one for the white collar jobs and one for the blue
// collar jobs. A click asks the server for that list, and the job titles show under the links.
// Each title is a link to the page with that job's details.
export default function UploadedPosters() {
  const [chosen, setChosen] = useState(""); // the category we are showing, or "" before the first click
  const [jobs, setJobs] = useState([]); // the job titles of the chosen category
  const [state, setState] = useState("idle"); // idle, loading, done or failed
  const latest = useRef(0); // so a slow answer cannot replace a newer one

  async function show(category) {
    const mine = ++latest.current;
    setChosen(category);
    setState("loading");
    try {
      const reply = await fetch(`/api/jobs?category=${encodeURIComponent(category)}`);
      if (!reply.ok) throw new Error(`The server said ${reply.status}`);
      const data = await reply.json();
      if (mine !== latest.current) return;
      setJobs(data.jobs);
      setState("done");
    } catch {
      if (mine !== latest.current) return;
      setState("failed");
    }
  }

  const kind = KINDS.find((item) => item.category === chosen);

  return (
    <section className="uploaded">
      <h2>Uploaded posters</h2>

      <div className="kinds">
        {KINDS.map((item) => (
          <button
            key={item.category}
            type="button"
            className="kind"
            aria-pressed={item.category === chosen}
            onClick={() => show(item.category)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="jobs" aria-live="polite">
        {state === "loading" && <p className="jobs-note">Loading…</p>}
        {state === "failed" && <p className="error">We could not load the jobs. Please try again.</p>}
        {state === "done" && jobs.length === 0 && (
          <p className="jobs-note">No {kind.label.toLowerCase()} jobs yet.</p>
        )}
        {state === "done" && jobs.length > 0 && (
          <>
            <h3>
              {kind.label} jobs ({jobs.length})
            </h3>
            <ul>
              {jobs.map((job, index) => (
                <li key={`${job.poster_id} ${index}`}>
                  <a href={jobPath(job.poster_id, job.job_index)}>{job.job_title}</a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
