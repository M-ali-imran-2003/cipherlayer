import { Link } from "react-router-dom";
import Card from "../components/Card";
import { useAsync } from "../hooks/useAsync";
import { useServerStatus } from "../hooks/useServerStatus";
import { api, errorMessage, formatBytes } from "../lib/api";

const FEATURES = [
  { to: "/encrypt", title: "Encrypt / Decrypt", text: "Protect any file with a password using a chain of classical ciphers plus AES-256-GCM." },
  { to: "/visualizer", title: "Cipher Visualizer", text: "Watch every step of Caesar, Vigenère, Autokey, Playfair, Hill and Transposition." },
  { to: "/lab", title: "Cryptanalysis Lab", text: "Break classical ciphers with frequency analysis, brute force and known-plaintext attacks." },
  { to: "/learn", title: "Learn", text: "Why classical ciphers fall and why modern encryption is needed." },
];

function BackendCheck() {
  const { status, retry } = useServerStatus();
  const { data, error, loading, reload } = useAsync(() => api.ciphers(), [], status === "ready");

  return (
    <Card title="Backend connection">
      {status === "checking" || status === "waking" ? (
        <p className="text-slate-600 dark:text-slate-300">Connecting to the server…</p>
      ) : status === "error" ? (
        <p className="text-red-700 dark:text-red-300">
          The server is not reachable.{" "}
          <button type="button" className="font-semibold underline" onClick={retry}>
            Try again
          </button>
        </p>
      ) : loading ? (
        <p className="text-slate-600 dark:text-slate-300">Loading ciphers…</p>
      ) : error ? (
        <p role="alert" className="text-red-700 dark:text-red-300">
          {errorMessage(error)}{" "}
          <button type="button" className="font-semibold underline" onClick={reload}>
            Retry
          </button>
        </p>
      ) : data ? (
        <div className="space-y-4">
          <p className="font-medium text-emerald-700 dark:text-emerald-400">✓ Connected: {data.ciphers.length} ciphers available</p>
          <ul className="flex flex-wrap gap-2" aria-label="Available ciphers">
            {data.ciphers.map((c) => (
              <li
                key={c.name}
                title={c.description}
                className="rounded-full border border-slate-300 px-3 py-1 text-sm dark:border-slate-700"
              >
                {c.display_name}
                {c.file_mode && <span className="ml-1 text-xs text-indigo-600 dark:text-indigo-300">· files</span>}
              </li>
            ))}
          </ul>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Max file size</dt>
              <dd className="font-semibold">{formatBytes(data.limits.max_file_bytes)}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Min password</dt>
              <dd className="font-semibold">{data.limits.min_password_chars} characters</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Max ciphers chained</dt>
              <dd className="font-semibold">{data.limits.max_sequence}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Visualizer length</dt>
              <dd className="font-semibold">{data.limits.max_trace_chars} letters</dd>
            </div>
          </dl>
        </div>
      ) : null}
    </Card>
  );
}

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="py-6 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Encrypt files. <span className="text-indigo-600 dark:text-indigo-400">Understand how.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
          CipherLayer combines classical ciphers with modern AES-256-GCM, and lets you watch, and then break, the classical ones.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/encrypt" className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700">
            Encrypt a file
          </Link>
          <Link to="/lab" className="rounded-lg border border-slate-300 px-5 py-2.5 font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
            Open the Lab
          </Link>
        </div>
      </section>

      <section aria-labelledby="how" className="grid gap-4 md:grid-cols-2">
        <h2 id="how" className="sr-only">How it works</h2>
        <Card title="Layer 1: classical ciphers">
          <p className="text-slate-600 dark:text-slate-300">
            Your file becomes Base64 text and passes through a sequence you choose: Vigenère, Playfair, Hill, Autokey, Transposition. Great for learning, but
            not secure on its own.
          </p>
        </Card>
        <Card title="Layer 2: AES-256-GCM">
          <p className="text-slate-600 dark:text-slate-300">
            The result is encrypted with modern AES-GCM. This layer provides the real confidentiality and detects any tampering. One password unlocks everything.
          </p>
        </Card>
      </section>

      <section aria-labelledby="features" className="grid gap-4 sm:grid-cols-2">
        <h2 id="features" className="sr-only">Features</h2>
        {FEATURES.map((f) => (
          <Link
            key={f.to}
            to={f.to}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-400 hover:shadow dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500"
          >
            <h3 className="text-lg font-semibold">{f.title}</h3>
            <p className="mt-1 text-slate-600 dark:text-slate-300">{f.text}</p>
          </Link>
        ))}
      </section>

      <BackendCheck />
    </div>
  );
}
