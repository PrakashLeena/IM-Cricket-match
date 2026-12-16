import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto mt-10 max-w-md p-8 text-center">
      <p className="display text-6xl font-bold text-pitch-600 dark:text-flood">0 (0)</p>
      <h1 className="mt-2 text-lg font-bold">Out for a duck — page not found</h1>
      <Link href="/" className="btn-primary mt-5">
        Back to live scores
      </Link>
    </div>
  );
}
