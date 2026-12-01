import { useEffect, useState } from "react";
import { BookOpen, MessageSquare, FileText, ArrowRight, LoaderCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { getSubjects } from "../api/subjects";
import { getDocuments } from "../api/documents";
import { getConversations } from "../api/conversations";

function asArray(value) { return Array.isArray(value) ? value : value?.results ?? []; }

export default function DashboardPage() {
  const [subjects, setSubjects] = useState([]);
  const [stats, setStats] = useState({ subjects: 0, documents: 0, conversations: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const items = asArray(await getSubjects());
        const counts = await Promise.all(items.map(async (subject) => {
          const [docs, chats] = await Promise.all([
            getDocuments(subject.id),
            getConversations(subject.id),
          ]);
          return {
            documents: asArray(docs).filter((d) => String(typeof d.subject === "object" ? d.subject?.id : d.subject) === String(subject.id)).length,
            conversations: asArray(chats).length,
          };
        }));
        if (!cancelled) {
          setSubjects(items);
          setStats({ subjects: items.length, documents: counts.reduce((n, item) => n + item.documents, 0), conversations: counts.reduce((n, item) => n + item.conversations, 0) });
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) setError("Could not load dashboard data. Try refreshing the page.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const cards = [
    { label: "Subjects", value: stats.subjects, icon: BookOpen, path: "/subjects" },
    { label: "Documents", value: stats.documents, icon: FileText, path: "/subjects" },
    { label: "Conversations", value: stats.conversations, icon: MessageSquare, path: "/subjects" },
  ];

  return (
    <div className="space-y-10">
      <div><h1 className="text-3xl font-semibold tracking-tight text-zinc-900">Your workspace</h1><p className="mt-2 text-sm text-zinc-500">Everything you need to study, all in one place.</p></div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(({ label, value, icon: Icon, path }) => (
          <Link to={path} key={label} className="group rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm" aria-label={`View ${label.toLowerCase()}`}>
            <Icon size={20} className="mb-4 text-zinc-500 group-hover:text-indigo-600" />
            <p className="text-sm text-zinc-500">{label}</p>
            <h2 className="mt-1 text-2xl font-semibold text-zinc-900">{loading ? <LoaderCircle size={20} className="animate-spin" /> : error ? "—" : value}</h2>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600">Explore subjects <ArrowRight size={13} /></span>
          </Link>
        ))}
      </div>
      <section>
        <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-semibold text-zinc-900">Your subjects</h2><Link to="/subjects" className="flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700">View all <ArrowRight size={16} /></Link></div>
        {loading ? <p className="text-sm text-zinc-500">Loading subjects...</p> : subjects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-6 py-12 text-center"><BookOpen size={24} className="mx-auto text-zinc-400" /><p className="mt-3 text-sm text-zinc-600">No subjects yet.</p><Link to="/subjects" className="mt-3 inline-block text-sm font-medium text-indigo-600">Create your first subject</Link></div>
        ) : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{subjects.slice(0, 6).map((subject) => <Link key={subject.id} to={`/subjects/${subject.id}`} className="rounded-xl border border-zinc-200 p-5 transition hover:border-indigo-300 hover:shadow-sm"><BookOpen size={20} className="mb-3 text-indigo-600" /><h3 className="font-medium text-zinc-900">{subject.name}</h3><p className="mt-2 text-xs text-zinc-500">Open study workspace</p></Link>)}</div>}
      </section>
    </div>
  );
}
