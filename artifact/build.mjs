/**
 * Builds the static preview: one self-contained artifact/dist/index.html (JS + CSS inline).
 * Run: npm run build:artifact
 * Routes are found automatically (every src/app/**\/page.tsx), so new pages need no registration.
 */
import { build } from "esbuild";
import { compile, optimize } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const src = join(root, "src");
const appDir = join(src, "app");

function pages(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name === "api") continue;
      pages(p, out);
    } else if (name === "page.tsx") out.push(p);
  }
  return out;
}
const routes = pages(appDir).map((file) => {
  const route = "/" + relative(appDir, dirname(file)).split(/[\\/]/).filter((s) => s && !s.startsWith("(")).join("/");
  return { route: route === "/" ? "/" : route.replace(/\/$/, ""), file };
});
if (routes.some((r) => r.route.includes("["))) throw new Error("dynamic routes are not supported by the static preview");

const shims = {
  "next/link": join(here, "shims/link.tsx"),
  "next/navigation": join(here, "shims/navigation.ts"),
};

const version = `preview-${Date.now().toString(36)}`;
const js = await build({
  entryPoints: [join(here, "main.tsx")],
  bundle: true,
  write: false,
  format: "iife",
  minify: true,
  target: "es2022",
  jsx: "automatic",
  legalComments: "none",
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.APP_VERSION": JSON.stringify(version),
    "process.env.APP_BUILT_AT": JSON.stringify(new Date().toISOString()),
  },
  loader: { ".png": "dataurl", ".svg": "dataurl", ".woff2": "dataurl" },
  plugins: [
    {
      name: "preview",
      setup(b) {
        b.onResolve({ filter: /^virtual:routes$/ }, () => ({ path: "routes", namespace: "virtual" }));
        b.onLoad({ filter: /.*/, namespace: "virtual" }, () => ({
          resolveDir: root,
          loader: "ts",
          contents:
            routes.map((r, i) => `import P${i} from ${JSON.stringify(r.file)};`).join("\n") +
            `\nexport const ROUTES = {${routes.map((r, i) => `${JSON.stringify(r.route)}: P${i}`).join(", ")}};`,
        }));
        b.onResolve({ filter: /^next\/(link|navigation)$/ }, (a) => ({ path: shims[a.path] }));
        b.onResolve({ filter: /^@\// }, (a) => ({ path: resolveTs(join(src, a.path.slice(2))) }));
        b.onResolve({ filter: /^server-only$/ }, () => ({ path: "server-only", namespace: "empty" }));
        b.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "" }));
      },
    },
  ],
});
if (js.errors.length) process.exit(1);

function resolveTs(p) {
  for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    try {
      if (statSync(p + ext).isFile()) return p + ext;
    } catch {}
  }
  return p;
}

// Tailwind v4: compile globals.css against the classes used anywhere in src/.
const cssIn = readFileSync(join(appDir, "globals.css"), "utf8");
const compiler = await compile(cssIn, { base: appDir, onDependency() {} });
const scanner = new Scanner({ sources: [{ base: src, pattern: "**/*", negated: false }] });
const css = optimize(compiler.build(scanner.scan()), { minify: true }).code;

const fonts = "https://fonts.googleapis.com/css2?family=Heebo:wght@300..800&family=Inter:wght@300..800&display=swap";
const html = `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f5f9ff">
<title>GLOWUP AI</title>
<meta name="claude:search" content="A Hebrew glow-up coach app preview: a 30-day plan, daily tasks, a coach chat, a tip library and checks of viral TikTok glow-up trends with verdicts and sources. Runs in demo mode with sample answers from its own checked tips. Similar to a habit tracker and self-care planner.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fonts}">
<style>:root{--font-inter:"Inter";--font-heebo:"Heebo"}</style>
<style>${css}</style>
</head>
<body class="min-h-dvh">
<div id="root"></div>
<script>${js.outputFiles[0].text.replace(/<\/script/gi, "<\\/script")}</script>
</body>
</html>
`;
mkdirSync(join(here, "dist"), { recursive: true });
writeFileSync(join(here, "dist/index.html"), html);
console.log(`routes: ${routes.length} | index.html: ${Math.round(html.length / 1024)} KB`);
