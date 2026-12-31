import { useEffect, useState } from "react";

// One small card with a photo in it, and an × to take it off.
export default function SmallPhoto({ file, onRemove }) {
  const [url, setUrl] = useState();

  // Makes a link the browser can show. The memory is freed when the photo is taken off.
  useEffect(() => {
    const link = URL.createObjectURL(file);
    setUrl(link);
    return () => URL.revokeObjectURL(link);
  }, [file]);

  return (
    <li className="photo">
      {/* The name is not written on the card. It shows when you point at the photo. */}
      {url && <img src={url} alt={file.name} title={file.name} />}
      <button type="button" className="remove" aria-label={`Remove ${file.name}`} onClick={onRemove}>
        <svg viewBox="0 0 10 10" aria-hidden="true">
          <path d="M1 1l8 8M9 1L1 9" />
        </svg>
      </button>
    </li>
  );
}
