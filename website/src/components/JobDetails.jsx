import { useEffect, useState } from "react";

// A value we have nothing to show for: "N/A", or nothing at all.
const clean = (list) => list.filter((item) => item && item.trim() !== "" && item.trim() !== "N/A");
const empty = (value) => (Array.isArray(value) ? clean(value).length === 0 : !value || value.trim() === "" || value.trim() === "N/A");

// The value of a field, from its path. For example "compensation.salary".
const valueAt = (job, path) => path.split(".").reduce((value, key) => value?.[key], job);

// Two values are the same when they say the same thing.
const same = (a, b) => (Array.isArray(a) ? JSON.stringify(clean(a)) === JSON.stringify(clean(b)) : a.trim() === b.trim());

const YES_NO = ["Yes", "No"];

// The job's details, sorted into sections. Each section becomes one card on the page.
// A row is [label, path, extras]. The path says which field of the job it is. A list can be
// shown as small tags ({ tags: true }), and a field that only allows a few values has them in
// { options }. A row with nothing to show is left out, and so is a card with no rows left.
// "original" is the AI's version of the job. It is only there when people recommended changes,
// and a row that differs from it is marked as recommended.
function sectionsOf(job, original) {
  return [
    {
      title: "About the job",
      rows: [
        ["Company", "company"],
        ["City", "city"],
        ["Country", "country"],
        ["Category", "category", { options: ["white collar", "blue collar"] }],
        // Blue collar jobs call this "quantity", the others call it "positions".
        ["People needed", "positions" in job ? "positions" : "quantity"],
        ["What the work is", "job_description"],
        ["Skills", "skills", { tags: true }],
      ],
    },
    {
      title: "Pay",
      rows: [
        ["Salary", "compensation.salary"],
        ["Overtime", "compensation.is_overtime_provided", { options: YES_NO }],
        ["Overtime details", "compensation.overtime_note"],
        ["Food allowance", "compensation.allowance.food_allowance"],
        ["Housing allowance", "compensation.allowance.accommodation_allowance"],
        ["Trip allowance", "compensation.allowance.trip_allowance"],
        ["Trip allowance details", "compensation.allowance.trip_allowance_note"],
      ],
    },
    { title: "Benefits", rows: [["What the worker gets", "benefits"]] },
    {
      title: "Working hours",
      rows: [
        ["Hours", "duty_hours"],
        ["Days", "work_days"],
      ],
    },
    {
      title: "Education and certificates",
      rows: [
        ["Education", "education"],
        ["Fields of study", "specialization", { tags: true }],
        ["Certificates", "certification", { tags: true }],
      ],
    },
    {
      title: "Experience",
      rows: [
        ["Years", "experience_years"],
        ["Details", "experience_note"],
        ["Gulf experience", "gulf_experience_required", { options: ["Yes", "No", "Preferred"] }],
        ["Gulf experience details", "gulf_experience_note"],
      ],
    },
    {
      title: "Who can apply",
      rows: [
        ["Age", "age_requirement"],
        ["Conditions", "candidate_conditions"],
      ],
    },
    {
      title: "Visa",
      rows: [
        ["Visa type", "visa_type"],
        ["Details", "visa_type_note"],
      ],
    },
    {
      title: "Interview",
      rows: [
        ["How", "interview_mode"],
        ["Details", "interview_note"],
      ],
    },
    { title: "How to apply", rows: [["What to send or do", "application_conditions"]] },
    { title: "Other notes", rows: [["Notes", "other_notes"]] },
    {
      title: "Recruiter",
      rows: [
        ["Name", "recruiter.name"],
        ["Phone", "recruiter.phone"],
        ["WhatsApp", "recruiter.whatsapp"],
        ["Email", "recruiter.email"],
        ["Address", "recruiter.address"],
        ["Licence number", "recruiter.licence_number"],
      ],
    },
  ]
    .map((section) => ({
      ...section,
      rows: section.rows
        .map(([label, path, extras = {}]) => ({
          label,
          path,
          original: valueAt(job, path), // what we show now: the baseline for a new edit
          recommended: original != null && JSON.stringify(valueAt(job, path)) !== JSON.stringify(valueAt(original, path)),
          ...extras,
        }))
        .filter((row) => !empty(row.original ?? "")),
    }))
    .filter((section) => section.rows.length > 0);
}

// One field of the job: its name, its value, and an Edit button next to the value.
// An edit is only a suggestion. It is kept on the page until the person sends it with
// "Recommend changes", and the job itself is not changed.
function Field({ row, edited, onEdit }) {
  const { label, path, original, options, tags, recommended } = row;
  const isList = Array.isArray(original);
  const shown = edited ?? original;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  function start() {
    setDraft(isList ? clean(shown).join("\n") : shown);
    setEditing(true);
  }

  function save() {
    const next = isList ? draft.split("\n").map((line) => line.trim()).filter(Boolean) : draft.trim();
    onEdit(path, same(next, original) ? undefined : next); // back to the original means no edit
    setEditing(false);
  }

  function undo() {
    onEdit(path, undefined);
    setEditing(false);
  }

  // Escape cancels. Ctrl or Command with Enter saves.
  function keys(event) {
    if (event.key === "Escape") setEditing(false);
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) save();
  }

  const isEdited = edited !== undefined;
  const nothing = isList ? clean(shown).length === 0 : shown === "";

  return (
    <div className={`row${isEdited ? " is-edited" : ""}`}>
      <dt>
        {label}
        {isEdited ? <span className="edited-tag">Edited</span> : recommended && <span className="edited-tag recommended-tag">Recommended</span>}
      </dt>

      {editing ? (
        <dd className="editor">
          {options ? (
            <select aria-label={label} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={keys} autoFocus>
              {[...new Set([...options, draft])].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          ) : (
            <textarea
              aria-label={isList ? `${label} (one on each line)` : label}
              value={draft}
              rows={isList ? Math.max(3, draft.split("\n").length + 1) : Math.max(2, Math.ceil(draft.length / 50))}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={keys}
              autoFocus
            />
          )}
          {isList && <p className="editor-hint">One on each line.</p>}
          <div className="editor-buttons">
            <button type="button" className="small primary" onClick={save}>
              Save
            </button>
            <button type="button" className="small" onClick={() => setEditing(false)}>
              Cancel
            </button>
            {isEdited && (
              <button type="button" className="small" onClick={undo}>
                Undo my edit
              </button>
            )}
          </div>
        </dd>
      ) : (
        <>
          <dd>
            {nothing ? (
              <span className="removed">(removed)</span>
            ) : isList ? (
              <ul className={tags ? "tags" : "lines"}>
                {clean(shown).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            ) : (
              shown
            )}
          </dd>
          <button type="button" className="small edit" aria-label={`Edit ${label}`} onClick={start}>
            Edit
          </button>
        </>
      )}
    </div>
  );
}

// The poster itself, shown next to the details. Click it to open it full size in a new tab.
// If we have no picture for this poster, nothing is shown.
function PosterPicture({ posterId, name }) {
  const [missing, setMissing] = useState(false);
  const address = `/api/poster-image?poster_id=${posterId}`;
  if (missing) return null;
  return (
    <aside className="job-poster">
      <a href={address} target="_blank" rel="noopener" title="Open the poster full size">
        <img src={address} alt={`The poster ${name}`} onError={() => setMissing(true)} />
      </a>
      <p>Click the poster to see it full size.</p>
    </aside>
  );
}

// The page for one job. The address says which poster and which job on it.
export default function JobDetails({ posterId, index }) {
  const [state, setState] = useState("loading"); // loading, done, missing or failed
  const [data, setData] = useState(null);
  const [edits, setEdits] = useState({}); // path -> the value the person suggests
  const [recommend, setRecommend] = useState("idle"); // idle, sending, sent or failed
  const [comment, setComment] = useState("");
  const [commentState, setCommentState] = useState("idle"); // idle, sending, sent or failed

  // Asks the server for the job. It gives the recommended version if there is one, and the AI's
  // version if not. A late answer is ignored once we have left (stillHere() is false).
  async function load(stillHere) {
    const reply = await fetch(`/api/job?poster_id=${posterId}&index=${index}`);
    if (reply.status === 404) return stillHere() && setState("missing");
    if (!reply.ok) throw new Error(`The server said ${reply.status}`);
    const answer = await reply.json();
    if (!stillHere()) return;
    setData(answer);
    setState("done");
  }

  useEffect(() => {
    let current = true;
    setState("loading");
    setEdits({});
    setRecommend("idle");
    setComment("");
    setCommentState("idle");
    window.scrollTo(0, 0);
    load(() => current).catch(() => current && setState("failed"));
    return () => {
      current = false;
    };
  }, [posterId, index]);

  function changeField(path, value) {
    setRecommend("idle");
    setEdits((old) => {
      const next = { ...old };
      if (value === undefined) delete next[path];
      else next[path] = value;
      return next;
    });
  }

  // Sends the person's edits as a recommendation. The job is not changed.
  async function sendRecommendation() {
    setRecommend("sending");
    try {
      const reply = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          poster_id: posterId,
          job_index: index,
          changes: Object.entries(edits).map(([path, to]) => ({ path, to })),
        }),
      });
      if (!reply.ok) throw new Error(`The server said ${reply.status}`);
      setEdits({});
      setRecommend("sent");
    } catch {
      setRecommend("failed");
      return;
    }
    // The page now shows the recommended version. If this reload fails, the old one stays.
    await load(() => true).catch(() => {});
  }

  async function sendComment(event) {
    event.preventDefault();
    if (comment.trim() === "" || commentState === "sending") return;
    setCommentState("sending");
    try {
      const reply = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poster_id: posterId, job_index: index, text: comment }),
      });
      if (!reply.ok) throw new Error(`The server said ${reply.status}`);
      setComment("");
      setCommentState("sent");
    } catch {
      setCommentState("failed");
      return;
    }
    await load(() => true).catch(() => {}); // so the new comment shows under the old ones
  }

  const editCount = Object.keys(edits).length;

  return (
    <article className="job">
      <a className="back" href="#/uploaded">
        ← Back to the jobs
      </a>

      {state === "loading" && <p className="jobs-note">Loading…</p>}
      {state === "missing" && <p className="error">We could not find that job.</p>}
      {state === "failed" && <p className="error">We could not load the job. Please try again.</p>}

      {state === "done" && (
        <div className="job-layout">
          {/* The details on the left, and the poster itself on the right. */}
          <div className="job-main">
          <h2 className="job-title">{data.job.job_title}</h2>
          <p className="job-from">From poster {data.poster_name}</p>
          {data.original && JSON.stringify(data.original) !== JSON.stringify(data.job) && (
            <p className="job-recommended">This job shows the changes people recommended. They are marked "Recommended".</p>
          )}
          <div className="cards">
            {sectionsOf(data.job, data.original).map((section) => (
              <section key={section.title} className="card">
                <h3>{section.title}</h3>
                <dl>
                  {section.rows.map((row) => (
                    <Field key={row.path} row={row} edited={edits[row.path]} onEdit={changeField} />
                  ))}
                </dl>
              </section>
            ))}

            {/* Only there when the person has changed something. */}
            {(editCount > 0 || recommend !== "idle") && (
              <div className="recommend">
                {editCount > 0 && (
                  <>
                    <button type="button" className="button" onClick={sendRecommendation} disabled={recommend === "sending"}>
                      {recommend === "sending" ? "Sending…" : `Recommend changes (${editCount})`}
                    </button>
                    <p className="recommend-hint">These are only suggestions. The job above stays as it is.</p>
                  </>
                )}
                {recommend === "sent" && (
                  <p className="notice" role="status">
                    Thank you. Your recommended changes were sent.
                  </p>
                )}
                {recommend === "failed" && (
                  <p className="error" role="alert">
                    We could not send your changes. Please try again.
                  </p>
                )}
              </div>
            )}

            <form className="card comment" onSubmit={sendComment}>
              <h3>Comments</h3>
              {data.comment && <p className="saved-comment">{data.comment}</p>}
              <label className="comment-label" htmlFor="comment-box">
                Leave a comment
              </label>
              <textarea
                id="comment-box"
                value={comment}
                rows={4}
                maxLength={2000}
                placeholder="Write your comment about this job here"
                onChange={(event) => {
                  setComment(event.target.value);
                  setCommentState("idle");
                }}
              />
              <button type="submit" className="button" disabled={comment.trim() === "" || commentState === "sending"}>
                {commentState === "sending" ? "Sending…" : "Submit comment"}
              </button>
              {commentState === "sent" && (
                <p className="notice" role="status">
                  Thank you. Your comment was sent.
                </p>
              )}
              {commentState === "failed" && (
                <p className="error" role="alert">
                  We could not send your comment. Please try again.
                </p>
              )}
            </form>
          </div>
          </div>
          <PosterPicture posterId={posterId} name={data.poster_name} />
        </div>
      )}
    </article>
  );
}
