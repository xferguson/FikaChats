/**
 * Shell adapter: glob-loads `/content/**\/*.json` at build time and validates it once.
 * `loadContent` takes the file map as an argument so tests can inject their own.
 */
import { type ValidationResult, validateContentFiles } from './validate';

const bundled = import.meta.glob<unknown>('/content/**/*.json', { eager: true, import: 'default' });

export const loadContent = (files: Readonly<Record<string, unknown>> = bundled): ValidationResult =>
  validateContentFiles(
    Object.fromEntries(Object.entries(files).map(([p, v]) => [p.replace(/^\//, ''), v])),
  );
