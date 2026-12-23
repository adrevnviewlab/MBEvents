export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
    return nextResolve(url.href, context);
  }
  // Next's root entry points are CommonJS files without an exports map, so Node needs the extension.
  if (specifier === "next/headers" || specifier === "next/navigation") return nextResolve(`${specifier}.js`, context);
  return nextResolve(specifier, context);
}
