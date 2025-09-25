import { useEffect, useState } from 'react';
import auth0 from './assets/auth0.svg';

const authAppURL = import.meta.env.VITE_AUTH_APP_BASE_URL;
const returnTo = encodeURIComponent(window.location.origin);

type Session = {
  isLoggedIn: boolean;
  user: Object;
};

function App() {
  const [session, setSession] = useState<Session>();
  const [error, setError] = useState();

  useEffect(() => {
    fetch(`${authAppURL}/auth/profile`, {
      credentials: 'include',
    })
      .then((res) => res.json())
      .then((data) => {
        console.log('💬 ~ App ~ data:', data);
        return setSession(data);
      })
      .catch((error) => setError(error));
  }, [setSession]);

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 font-sans text-slate-100">
      <header className="sticky top-0 z-40 flex w-full items-center justify-between gap-6 border-b border-slate-700 bg-slate-900/70 px-6 py-4 backdrop-blur supports-[backdrop-filter]:bg-slate-900/60">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight">Auth Demo</h1>
        </div>

        <div className="flex items-center gap-3">
          {session?.isLoggedIn ? (
            <a
              href={`${authAppURL}/auth/logout?returnTo=${returnTo}`}
              className="rounded-md bg-gradient-to-r from-slate-700 to-slate-600 px-5 py-2 text-sm font-medium text-slate-100 shadow-sm ring-1 ring-inset ring-slate-700 transition hover:from-slate-600 hover:to-slate-500"
            >
              Logout
            </a>
          ) : (
            <a
              href={`${authAppURL}/auth/login?returnTo=${returnTo}`}
              className="relative overflow-hidden rounded-md bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              Login
            </a>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-24 px-6 py-16">
        <section className="space-y-8 text-center">
          <div className="flex items-center justify-center gap-10">
            <img src={auth0} className="logo react h-20 w-20" alt="Auth0 logo" />
          </div>
          <h2 className="bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 bg-clip-text text-5xl font-extrabold tracking-tight text-transparent drop-shadow-sm">
            Auth0 + Vite React App
          </h2>
          <p className="mx-auto max-w-2xl text-pretty text-base leading-relaxed text-slate-300">
            A minimal playground to wire up authentication. This page is intentionally simple so you
            can focus on integrating identity flows (login, logout, profile retrieval, route
            protection).
          </p>
        </section>

        <section className="space-y-4">
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <div className="rounded-md border border-slate-700 bg-slate-900/40 p-4 text-left">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Session
            </h4>
            <pre className="whitespace-pre-wrap break-all text-xs text-slate-300">
              {session ? JSON.stringify({ session }, null, 2) : 'Not authenticated'}
            </pre>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
