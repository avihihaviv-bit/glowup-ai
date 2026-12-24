/** Static preview entry: every page under src/app, routed by hash, with no server (the app runs in demo mode). */
import { createRoot } from "react-dom/client";
import { Suspense, type ComponentType } from "react";
import { ROUTES } from "virtual:routes";
import { AppShell } from "@/components/AppShell";
import { LangSync } from "@/components/LangSync";
import { usePath } from "./shims/router";

const PAGES = ROUTES as Record<string, ComponentType>;
// Pages outside the (app) group render without the shell.
const BARE = new Set(["/onboarding"]);

function App() {
  const path = usePath();
  const Page = PAGES[path] ?? PAGES["/"];
  const page = (
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  );
  return (
    <>
      <LangSync />
      {BARE.has(path) ? page : <AppShell key="shell">{page}</AppShell>}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
