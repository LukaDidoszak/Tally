import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const fontLicenses = [
  readFileSync(
    fileURLToPath(new URL("./public/licenses/Inter-OFL.txt", import.meta.url)),
    "utf8"
  ),
  readFileSync(
    fileURLToPath(new URL("./public/licenses/InstrumentSerif-OFL.txt", import.meta.url)),
    "utf8"
  ),
].join("\n\n");

function stripStandaloneIcons() {
  return {
    name: "strip-standalone-icons",
    transformIndexHtml(html) {
      return html
        .replace(/\s*<link rel="icon"[^>]*>\s*/g, "\n")
        .replace(/\s*<link rel="apple-touch-icon"[^>]*>\s*/g, "\n");
    },
  };
}

function injectFontLicenses() {
  return {
    name: "inject-font-licenses",
    transformIndexHtml(html) {
      const escaped = fontLicenses
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
      return html.replace(
        "</body>",
        `  <template id="font-licenses" hidden><pre>${escaped}</pre></template>\n  </body>`
      );
    },
  };
}

function assertStandaloneHtml() {
  return {
    name: "assert-standalone-html",
    closeBundle() {
      const html = readFileSync("dist-single/index.html", "utf8");
      const external = [
        /<script[^>]+src=/i,
        /<link[^>]+rel=["']stylesheet["'][^>]*href=/i,
        /<link[^>]+rel=["'](?:icon|apple-touch-icon)["']/i,
      ].find((pattern) => pattern.test(html));
      if (external) {
        throw new Error(`Single-file build still references an external asset: ${external}`);
      }
    },
  };
}

export default defineConfig({
  base: "./",
  publicDir: false,
  plugins: [
    viteSingleFile(),
    stripStandaloneIcons(),
    injectFontLicenses(),
    assertStandaloneHtml(),
  ],
  build: {
    outDir: "dist-single",
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
  },
});
