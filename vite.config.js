import crypto from "crypto";
import fs from "fs";
import path from "path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const toOrigin = (raw, fallback) => {
  try {
    return new URL(raw).origin;
  } catch {
    return fallback;
  }
};

const buildCsp = (env, isDev, nonce) => {
  const apiOrigin = toOrigin(env.VITE_APP_targetUrl, "http://localhost:2020");
  const wsOrigin = toOrigin(env.VITE_APP_targetWSUrl, "ws://localhost:2020");
  const connectSources = ["'self'", apiOrigin, wsOrigin];
  if (isDev) {
    connectSources.push("http://localhost:5173", "ws://localhost:5173");
  }

  return [
    "default-src 'self'",
    isDev ? `script-src 'self' 'nonce-${nonce}'` : "script-src 'self'",
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' data: blob: https://i.ytimg.com",
    "font-src 'self' data:",
    "frame-src https://www.youtube.com",
    `connect-src ${Array.from(new Set(connectSources)).join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
};

const STATIC_SECURITY_HEADERS = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
};

const applySecurityHeaders = (res, env, isDev, nonce) => {
  for (const [k, v] of Object.entries(STATIC_SECURITY_HEADERS)) {
    res.setHeader(k, v);
  }
  res.setHeader("Content-Security-Policy", buildCsp(env, isDev, nonce));
};

const cspAndHiddenFilesPlugin = (env) => {
  const blockedDotSegment = /(?:^|\/)\.(?!vite(?:\/|$)|well-known(?:\/|$))[^/]+/i;
  let lastDevNonce = crypto.randomBytes(16).toString("base64");

  return {
    name: "csp-nonce-and-hidden-files",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url || "").split("?")[0];
        if (blockedDotSegment.test(pathname)) {
          res.statusCode = 404;
          res.end("Not Found");
          return;
        }
        const nonce = crypto.randomBytes(16).toString("base64");
        req.__cspNonce = nonce;
        lastDevNonce = nonce;
        applySecurityHeaders(res, env, true, nonce);
        next();
      });
    },
    transformIndexHtml(html) {
      return html
        .replace("__CSP_NONCE__", lastDevNonce)
        .replace(/<script\b(?![^>]*\bnonce=)/gi, `<script nonce="${lastDevNonce}"`);
    },
    configurePreviewServer(server) {
      const distDir = path.resolve(process.cwd(), "dist");
      const distIndex = path.join(distDir, "index.html");

      server.middlewares.use((req, res, next) => {
        const pathname = (req.url || "").split("?")[0];
        if (blockedDotSegment.test(pathname)) {
          res.statusCode = 404;
          res.end("Not Found");
          return;
        }
        const nonce = crypto.randomBytes(16).toString("base64");
        applySecurityHeaders(res, env, false, nonce);

        const safeRel = path.posix.normalize(pathname).replace(/^\/+/, "");
        const candidate = path.resolve(distDir, safeRel);
        const isExistingFile =
          safeRel &&
          candidate.startsWith(distDir) &&
          fs.existsSync(candidate) &&
          fs.statSync(candidate).isFile();

        if (!isExistingFile && fs.existsSync(distIndex)) {
          const html = fs.readFileSync(distIndex, "utf8").replace("__CSP_NONCE__", nonce);
          res.statusCode = 200;
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(html);
          return;
        }
        next();
      });
    },
  };
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), cspAndHiddenFilesPlugin(env)],
    server: {
      cors: false,
      headers: STATIC_SECURITY_HEADERS,
      fs: {
        deny: [".env", ".env.*", "*.key", "*.pem", "*.crt", "**/.git/**"],
      },
    },
    preview: {
      cors: false,
      headers: STATIC_SECURITY_HEADERS,
    },
    esbuild: {
      legalComments: "none",
    },
    build: {
      sourcemap: false,
      minify: "esbuild",
    },
  };
});
