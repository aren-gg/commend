import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page narrow"><div className="wrap stack">
      <h1>This link doesn&apos;t open anything</h1>
      <p>It may be incomplete, or the reference was withdrawn or deleted. Ask the person who sent it for a new one.</p>
      <Link className="button" href="/">Go to the home page</Link>
    </div></div>
  );
}
