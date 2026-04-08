import Link from 'next/link';

export default function ModuleCard({ id, title, description }) {
  return (
    <Link
      href={`/modules/${id}`}
      className="block rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-indigo-400 hover:shadow-md transition"
    >
      <div className="text-xs font-semibold text-indigo-600 mb-2">MODULE {id}</div>
      <div className="text-lg font-semibold text-slate-900">{title}</div>
      <p className="mt-2 text-sm text-slate-500">{description}</p>
    </Link>
  );
}
