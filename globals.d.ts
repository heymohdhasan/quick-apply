// Ambient declaration for side-effect CSS imports (e.g. third-party stylesheets
// like `yet-another-react-lightbox/styles.css`). The bundler handles these, but
// TypeScript needs a module declaration so the editor doesn't flag TS2882.
declare module "*.css";
