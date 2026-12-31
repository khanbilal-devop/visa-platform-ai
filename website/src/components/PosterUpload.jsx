import { useEffect, useRef, useState } from "react";
import SmallPhoto from "./SmallPhoto.jsx";

// The most files we take at one time.
const MAX_FILES = 20;

// The only files we allow.
const ENDINGS = [".jpg", ".jpeg", ".png", ".webp"];

// The name of a file can be changed, so we do not trust it. The first few bytes inside the
// file show what it really is, and renaming the file does not change them.
async function isReallyAllowed(file) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const start = String.fromCharCode(...bytes);
  return (
    start.startsWith("\xFF\xD8\xFF") || // JPG
    start.startsWith("\x89PNG\r\n\x1A\n") || // PNG
    (start.startsWith("RIFF") && start.endsWith("WEBP")) // WebP
  );
}

// Says why we can't use a file. The answer is empty when the file is fine.
async function findProblem(file) {
  const name = file.name.toLowerCase();
  const goodEnding = ENDINGS.some((ending) => name.endsWith(ending));
  try {
    if (!goodEnding || !(await isReallyAllowed(file))) {
      return `"${file.name}" is not a picture we can use. Please choose a JPG, PNG or WebP file.`;
    }
    const picture = await createImageBitmap(file); // fails when the picture is broken
    picture.close();
    return "";
  } catch {
    return `"${file.name}" could not be opened as a picture. Please choose another one.`;
  }
}

// The checksum of each file we accepted. It is worked out from the bytes inside the file, so
// two files with the same bytes give the same checksum, whatever their names are.
const checksums = new WeakMap();

async function checksumOf(file) {
  try {
    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  } catch {
    // The browser can't do it (for example on a page that is not secure). Fall back to a weaker id.
    return `${file.name} ${file.size} ${file.lastModified}`;
  }
}

// The picture as base64 text, which is how we send it to the server.
function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

// The same photo always gives the same id, so we can tell when it is picked twice.
function idOf(file) {
  return checksums.get(file);
}

export default function PosterUpload() {
  const picker = useRef(null);
  const startButton = useRef(null);
  const addCard = useRef(null);
  const [photos, setPhotos] = useState([]); // the good files, in the order they were picked
  const [errors, setErrors] = useState([]); // one message for each file we refused
  const [uploading, setUploading] = useState(false); // true while the files are being saved
  const [notice, setNotice] = useState(""); // the "files uploaded" message
  const [already, setAlready] = useState([]); // ids of posters the system already has
  const [unread, setUnread] = useState([]); // ids of posters we saved but the AI could not read
  const [status, setStatus] = useState(""); // what the Upload button says while it works
  const photosNow = useRef([]); // the same list, but always up to date inside the loop below
  const empty = photos.length === 0;
  const full = photos.length >= MAX_FILES;

  // The big box and the + card take each other's place. When that happens, this moves the
  // keyboard to the one that is now on screen, so it is not lost.
  const wasEmpty = useRef(empty);
  useEffect(() => {
    if (wasEmpty.current === empty) return;
    wasEmpty.current = empty;
    (empty ? startButton : addCard).current?.focus();
  }, [empty]);

  function openFileExplorer() {
    picker.current.click();
  }

  async function handlePick(event) {
    const files = [...event.target.files];
    event.target.value = ""; // so the same file can be picked again later
    if (files.length === 0) return;

    setErrors([]);
    setNotice("");
    let leftOut = 0;
    for (const file of files) {
      const problem = await findProblem(file);
      if (problem) {
        setErrors((old) => [...old, problem]);
        continue;
      }
      checksums.set(file, await checksumOf(file));
      if (photosNow.current.some((photo) => idOf(photo) === idOf(file))) {
        // same photo again: keep one copy and say nothing
      } else if (photosNow.current.length >= MAX_FILES) {
        leftOut++;
      } else {
        photosNow.current = [...photosNow.current, file];
        setPhotos(photosNow.current);
      }
    }
    if (leftOut > 0) {
      const files = leftOut === 1 ? "1 file was" : `${leftOut} files were`;
      setErrors((old) => [...old, `You can upload ${MAX_FILES} files at a time. ${files} not added.`]);
    }
  }

  function clearAll() {
    photosNow.current = [];
    setPhotos([]);
    setErrors([]);
    setNotice("");
    setAlready([]);
    setUnread([]);
  }

  // Sends one poster to the AI, one model at a time. The server answers each call with "done", or
  // with "not this one, try number N next". We stop when a model answers, and give up when the
  // list of models runs out. onModel says which model is being asked, so the button can show it.
  async function readPoster(file, models, onModel) {
    const image = await toBase64(file);
    let attempt = 0;
    while (attempt !== null) {
      onModel(models[attempt], attempt + 1, models.length);
      const reply = await fetch("/api/read-poster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poster_id: idOf(file), image, attempt }),
      });
      if (!reply.ok) throw new Error(`The server said ${reply.status}`);
      const answer = await reply.json();
      if (answer.done) return;
      attempt = answer.next; // null when that was the last model
    }
    throw new Error("None of the models could read it");
  }

  // Step 1: save a record for each poster. The checksum is its id and the details are empty.
  //   The server tells us which posters it already had. Those stay on screen with a message,
  //   and clicking Upload again sends them once more, this time on purpose.
  // Step 2: the AI reads each new poster, one after the other, and the answer is saved in its
  //   record. A poster the AI could not read stays on screen too, so it can be tried again.
  async function upload() {
    if (uploading) return;
    const sent = photosNow.current;
    const sentIds = sent.map(idOf);
    setUploading(true);
    setStatus("Uploading…");
    setErrors([]);
    try {
      const reply = await fetch("/api/posters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          posters: sent.map((file) => ({ poster_id: idOf(file), poster_name: file.name })),
          // the ones the user is sending again on purpose, or sent again after a failed reading
          replace: sentIds.filter((id) => already.includes(id) || unread.includes(id)),
        }),
      });
      if (!reply.ok) throw new Error(`The server said ${reply.status}`);
      const { existing = [] } = await reply.json();

      const toRead = sent.filter((file) => !existing.includes(idOf(file)));
      const failed = [];
      // The names of the models, so the button can say which one is working. If we cannot get
      // them, we still read the posters and the button just does not show a name.
      const models = toRead.length === 0 ? [] : await fetch("/api/read-poster").then((r) => r.json()).then((d) => d.models).catch(() => []);
      for (const [index, file] of toRead.entries()) {
        const which = toRead.length === 1 ? "Reading poster" : `Reading poster ${index + 1} of ${toRead.length}`;
        setStatus(`${which}…`);
        try {
          await readPoster(file, models, (model, tryNo, total) =>
            setStatus(model ? `${which}… ${model} (${tryNo} of ${total})` : `${which}…`),
          );
        } catch {
          failed.push(idOf(file));
        }
      }

      // The files that are done leave the screen. The ones the system already had and the ones
      // the AI could not read stay, and so does a file that was added while we were working.
      const stay = [...existing, ...failed];
      photosNow.current = photosNow.current.filter((file) => !sent.includes(file) || stay.includes(idOf(file)));
      setPhotos(photosNow.current);
      setAlready((old) => [...old.filter((id) => !sentIds.includes(id)), ...existing]);
      setUnread((old) => [...old.filter((id) => !sentIds.includes(id)), ...failed]);
      const done = toRead.length - failed.length;
      setNotice(done === 0 ? "" : done === 1 ? "1 file uploaded." : `${done} files uploaded.`);
    } catch {
      setErrors(["We could not upload the files. Please try again."]);
    } finally {
      setUploading(false);
    }
  }

  function removePhoto(file) {
    if (photos.length === 1) setErrors([]); // the last one: back to the start, with no old messages
    photosNow.current = photosNow.current.filter((photo) => photo !== file);
    setPhotos(photosNow.current);
    setAlready((old) => old.filter((id) => id !== idOf(file)));
    setUnread((old) => old.filter((id) => id !== idOf(file)));
  }

  // The posters the system already has, and what to do about it. They go away with their card.
  const alreadyThere = photos.filter((file) => already.includes(idOf(file)));

  // The messages about files we refused, or could not read. They show in the box, or above the cards.
  const problems = [
    ...errors,
    ...photos.filter((file) => unread.includes(idOf(file))).map((file) => `"${file.name}" could not be read. Click Upload to try again.`),
  ];
  const messages = problems.length > 0 && (
    <div className="errors" role="alert">
      {problems.map((error, index) => (
        <p key={index} className="error">
          {error}
        </p>
      ))}
    </div>
  );

  return (
    <>
      {/* The real file input is hidden. The button and the + card open it. */}
      <input ref={picker} type="file" accept={ENDINGS.join(",")} multiple onChange={handlePick} hidden />

      {/* At the start we show the big box. Once there is a photo, the box is gone and only the
          small cards are left, with a + card at the end to add more. */}
      {empty ? (
        <section className="upload">
          <h2>Upload job posters</h2>
          <p className="hint">Choose one or more pictures. JPG, PNG and WebP files work.</p>
          <button ref={startButton} type="button" className="button" onClick={openFileExplorer}>
            Upload posters
          </button>
          {messages}
          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
        </section>
      ) : (
        <section className="gallery">
          {messages}
          {(notice || alreadyThere.length > 0) && (
            <div className="notices" role="status">
              {notice && <p className="notice">{notice}</p>}
              {alreadyThere.map((file) => (
                <p key={idOf(file)} className="notice">
                  "{file.name}" is already in the system. Click Upload to upload it again.
                </p>
              ))}
            </div>
          )}
          <div className="tray">
            <button type="button" className="clear-all" aria-label="Clear all photos" title="Clear all photos" onClick={clearAll}>
              <svg viewBox="0 0 10 10" aria-hidden="true">
                <path d="M1 1l8 8M9 1L1 9" />
              </svg>
            </button>
            <ul className="photos" aria-label="Chosen posters">
            {photos.map((file) => (
              <SmallPhoto key={idOf(file)} file={file} onRemove={() => removePhoto(file)} />
            ))}
            {!full && (
            <li>
              <button
                ref={addCard}
                type="button"
                className="add-card"
                aria-label="Add more posters"
                title="Add more posters"
                onClick={openFileExplorer}
              >
                <svg viewBox="0 0 10 10" aria-hidden="true">
                  <path d="M5 1v8M1 5h8" />
                </svg>
              </button>
            </li>
            )}
          </ul>
          </div>
          {/* Saves the posters. Reading them with the AI comes later. */}
          <button type="button" className="button upload-go" onClick={upload} disabled={uploading}>
            {uploading ? status : photos.length === 1 ? "Upload 1 file" : `Upload ${photos.length} files`}
          </button>
        </section>
      )}
    </>
  );
}
