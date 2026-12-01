import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, LoaderCircle } from "lucide-react";
import { registerUser } from "../api/auth";

export default function SignupPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      // Confirm required fields against your Django register serializer.
      await registerUser({ email: email.trim(), password, password_confirm: confirmPassword, });
      navigate("/login", { replace: true });
    } catch (err) {
      const data = err.response?.data;
      setError(typeof data?.detail === "string" ? data.detail :
        data && typeof data === "object"
          ? Object.entries(data).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`).join(" | ")
          : "Unable to create account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAFAF9] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <BookOpen size={32} className="mx-auto mb-4 text-indigo-600" />
          <h1 className="text-3xl font-semibold text-zinc-900">Create your StudyAI account</h1>
          <p className="mt-2 text-sm text-zinc-500">Start your personal learning workspace.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-7 shadow-sm">
          <label className="block text-sm font-medium text-zinc-700">Email address
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-zinc-200 px-3 py-3 outline-none focus:border-indigo-500" />
          </label>
          <label className="block text-sm font-medium text-zinc-700">Password
            <input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-zinc-200 px-3 py-3 outline-none focus:border-indigo-500" />
          </label>
          <label className="block text-sm font-medium text-zinc-700">Confirm password
            <input type="password" autoComplete="new-password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-zinc-200 px-3 py-3 outline-none focus:border-indigo-500" />
          </label>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
            {loading && <LoaderCircle size={16} className="animate-spin" />}{loading ? "Creating account..." : "Create account"}
          </button>
          <p className="text-center text-sm text-zinc-600">Already have an account? <Link to="/login" className="font-medium text-indigo-600 hover:underline">Sign in</Link></p>
        </form>
      </div>
    </main>
  );
}
