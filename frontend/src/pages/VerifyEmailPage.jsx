
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }

    let cancelled = false;

    async function verifyEmail() {
      try {
        const response = await axios.post(
          "http://127.0.0.1:8000/api/v1/auth/verify-email/",
          { token }
        );

        if (!cancelled) {
          setStatus("success");
          setMessage(response.data.message);
        }
      } catch (error) {
        if (!cancelled) {
          setStatus("error");
          setMessage(
            error.response?.data?.error ||
              "Email verification failed."
          );
        }
      }
    }

    verifyEmail();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
        <h1 className="mb-4 text-2xl font-bold text-slate-900">
          StudyAI Email Verification
        </h1>

        {status === "loading" && (
          <p>Verifying your email address...</p>
        )}

        {status === "success" && (
          <div>
            <p className="mb-6 text-green-600">{message}</p>
            <Link
              to="/login"
              className="rounded-lg bg-blue-600 px-5 py-3 text-white"
            >
              Go to Login
            </Link>
          </div>
        )}

        {status === "error" && (
          <p className="text-red-600">{message}</p>
        )}
      </div>
    </div>
  );
}
