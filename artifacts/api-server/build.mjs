import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";
import esbuildPluginPino from "esbuild-plugin-pino";
import { rm, mkdir, symlink } from "node:fs/promises";
import { existsSync } from "node:fs";

// Plugins (e.g. 'esbuild-plugin-pino') may use `require` to resolve dependencies
globalThis.require = createRequire(import.meta.url);

const artifactDir = path.dirname(fileURLToPath(import.meta.url));

async function linkNativeBinary(distDir) {
  // libsql loads its native platform binary via require('@libsql/<target>').
  // When bundled, __dirname changes so we must make the binary reachable from dist/.
  // pnpm stores libsql's own deps under: <root>/node_modules/.pnpm/libsql@<ver>/node_modules/@libsql/
  const workspaceRoot = path.resolve(artifactDir, "../..");
  const pnpmStore = path.join(workspaceRoot, "node_modules", ".pnpm");
  const targets = ["linux-x64-gnu", "linux-x64-musl", "darwin-x64", "darwin-arm64", "win32-x64-msvc"];

  // Find the libsql versioned directory in the pnpm store
  let libsqlModules = null;
  if (existsSync(pnpmStore)) {
    const { readdir } = await import("node:fs/promises");
    const entries = await readdir(pnpmStore);
    const libsqlEntry = entries.find((e) => e.startsWith("libsql@"));
    if (libsqlEntry) {
      libsqlModules = path.join(pnpmStore, libsqlEntry, "node_modules", "@libsql");
    }
  }

  if (!libsqlModules) {
    console.warn("⚠️  Could not locate libsql in pnpm store — native binary symlinks skipped");
    return;
  }

  const destBase = path.join(distDir, "node_modules", "@libsql");
  await mkdir(destBase, { recursive: true });

  for (const target of targets) {
    const src = path.join(libsqlModules, target);
    const dest = path.join(destBase, target);
    if (!existsSync(src) || existsSync(dest)) continue;
    await symlink(src, dest, "junction");
    console.log(`  ✓ linked @libsql/${target}`);
  }
}

async function buildAll() {
  const distDir = path.resolve(artifactDir, "dist");
  await rm(distDir, { recursive: true, force: true });

  await esbuild({
    entryPoints: [path.resolve(artifactDir, "src/index.ts")],
    platform: "node",
    bundle: true,
    format: "esm",
    outdir: distDir,
    outExtension: { ".js": ".mjs" },
    logLevel: "info",
    // Some packages may not be bundleable, so we externalize them, we can add more here as needed.
    // Some of the packages below may not be imported or installed, but we're adding them in case they are in the future.
    // Examples of unbundleable packages:
    // - uses native modules and loads them dynamically (e.g. sharp)
    // - use path traversal to read files (e.g. @google-cloud/secret-manager loads sibling .proto files)
    external: [
      "*.node",
      // libsql native platform binaries — kept external so Node can resolve them
      // from dist/node_modules/@libsql/ (symlinked in post-build step below)
      "@libsql/linux-x64-gnu",
      "@libsql/linux-x64-musl",
      "@libsql/darwin-x64",
      "@libsql/darwin-arm64",
      "@libsql/win32-x64-msvc",
      "sharp",
      "better-sqlite3",
      "sqlite3",
      "canvas",
      "bcrypt",
      "argon2",
      "fsevents",
      "re2",
      "farmhash",
      "xxhash-addon",
      "bufferutil",
      "utf-8-validate",
      "ssh2",
      "cpu-features",
      "dtrace-provider",
      "isolated-vm",
      "lightningcss",
      "pg-native",
      "oracledb",
      "mongodb-client-encryption",
      "nodemailer",
      "handlebars",
      "knex",
      "typeorm",
      "protobufjs",
      "onnxruntime-node",
      "@tensorflow/*",
      "@prisma/client",
      "@mikro-orm/*",
      "@grpc/*",
      "@swc/*",
      "@aws-sdk/*",
      "@azure/*",
      "@opentelemetry/*",
      "@google-cloud/*",
      "@google/*",
      "googleapis",
      "firebase-admin",
      "@parcel/watcher",
      "@sentry/profiling-node",
      "@tree-sitter/*",
      "aws-sdk",
      "classic-level",
      "dd-trace",
      "ffi-napi",
      "grpc",
      "hiredis",
      "kerberos",
      "leveldown",
      "miniflare",
      "mysql2",
      "newrelic",
      "odbc",
      "piscina",
      "realm",
      "ref-napi",
      "rocksdb",
      "sass-embedded",
      "sequelize",
      "serialport",
      "snappy",
      "tinypool",
      "usb",
      "workerd",
      "wrangler",
      "zeromq",
      "zeromq-prebuilt",
      "playwright",
      "puppeteer",
      "puppeteer-core",
      "electron",
    ],
    sourcemap: "linked",
    plugins: [
      // pino relies on workers to handle logging, instead of externalizing it we use a plugin to handle it
      esbuildPluginPino({ transports: ["pino-pretty"] })
    ],
    // Make sure packages that are cjs only (e.g. express) but are bundled continue to work in our esm output file
    banner: {
      js: `import { createRequire as __bannerCrReq } from 'node:module';
import __bannerPath from 'node:path';
import __bannerUrl from 'node:url';

globalThis.require = __bannerCrReq(import.meta.url);
globalThis.__filename = __bannerUrl.fileURLToPath(import.meta.url);
globalThis.__dirname = __bannerPath.dirname(globalThis.__filename);
    `,
    },
  });

  // Symlink native libsql binaries into dist/node_modules so they resolve correctly at runtime
  await linkNativeBinary(distDir);
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
