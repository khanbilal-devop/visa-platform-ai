import { useEffect, useState } from "react";

// The pages of the site that have a link in the header. Each one has an address like #/uploaded.
// The first one is the home page, so an empty address also means "upload".
export const PAGES = [
  { name: "upload", path: "#/", label: "Upload posters" },
  { name: "uploaded", path: "#/uploaded", label: "Uploaded posters" },
];

// The address of one job: #/job/<poster id>/<which job on that poster>
export const jobPath = (posterId, index) => `#/job/${posterId}/${index}`;

// Reads the address and says which page it means. For a job it also gives the poster id and
// the number of the job.
function read() {
  const job = window.location.hash.match(/^#\/job\/([0-9a-f]{64})\/(\d{1,2})$/);
  if (job) return { name: "job", posterId: job[1], index: Number(job[2]) };
  const known = PAGES.find((page) => page.path === window.location.hash);
  return { name: known?.name ?? "upload" };
}

// Tells which page the address points to, and changes when the person clicks a link.
export default function usePage() {
  const [page, setPage] = useState(read);
  useEffect(() => {
    const update = () => setPage(read());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return page;
}
