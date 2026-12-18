import { defineConfig } from "vite";

// GitHub Pages project-site URL path. Must match the repository name exactly.
export default defineConfig({
  base: "/Abdalla-ibrahim-secondry-school/",
  esbuild: {
    loader: "jsx",
    include: /src\/.*\.js$/
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: { ".js": "jsx" }
    }
  }
});
