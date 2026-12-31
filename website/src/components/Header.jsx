import usePage, { PAGES } from "../usePage.js";

export default function Header() {
  // A job opens from the Uploaded posters list, so that link stays marked while we read it.
  const page = usePage();
  const current = page.name === "job" ? "uploaded" : page.name;
  return (
    <header className="header">
      <h1 className="title">Recruit.AI</h1>
      <p className="tagline">An AI-powered platform</p>
      <nav className="nav" aria-label="Pages">
        {PAGES.map((item) => (
          <a key={item.name} href={item.path} aria-current={item.name === current ? "page" : undefined}>
            {item.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
