import { readFileSync, readdirSync } from "node:fs";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const licenseFolder = new URL("./licenses/", import.meta.url);
const notices = readdirSync(licenseFolder)
  .sort()
  .map((file) => file + "\n\n" + readFileSync(new URL(file, licenseFolder), "utf8"))
  .join("\n\n");

export default defineConfig({
  base: "./",
  plugins: [
    viteSingleFile(),
    {
      name: "embed-third-party-notices",
      transformIndexHtml() {
        return [{
          tag: "script",
          attrs: { type: "text/plain", id: "third-party-notices" },
          children: notices,
          injectTo: "body",
        }];
      },
    },
  ],
  build: { target: "es2022", assetsInlineLimit: () => true },
});
