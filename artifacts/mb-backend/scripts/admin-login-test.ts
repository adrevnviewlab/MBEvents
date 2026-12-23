// Owner sign-in must never work without MB_ADMIN_PASSWORD (8+ characters).
process.env.DATABASE_URL = "pglite:memory";
(process.env as Record<string, string>).NODE_ENV = "test";
process.env.MB_ADMIN_EMAIL = "owner@example.com";
delete process.env.MB_ADMIN_PASSWORD;

const results: { name: string; pass: boolean; detail?: string }[] = [];
const check = (name: string, pass: boolean, detail = "") => results.push({ name, pass, detail });

async function rejects(run: () => Promise<unknown>) {
  try {
    await run();
    return false;
  } catch {
    return true;
  }
}

const { checkAdminLogin } = await import("../lib/admin.ts");
const { getDatabase } = await import("../lib/env.ts");
const db = getDatabase()!;

check("no owner password: 'admin' with a blank password is refused", await rejects(() => checkAdminLogin("admin", "")));
check("no owner password: owner email with a blank password is refused", await rejects(() => checkAdminLogin("owner@example.com", "")));
check("no owner password: any typed password is refused", await rejects(() => checkAdminLogin("admin", "anything-at-all")));

process.env.MB_ADMIN_PASSWORD = "short";
check("owner password shorter than 8 characters keeps sign-in closed", await rejects(() => checkAdminLogin("admin", "short")));

process.env.MB_ADMIN_PASSWORD = "correct-horse-battery";
check("wrong owner password is refused", await rejects(() => checkAdminLogin("admin", "wrong-password")));
check("blank password is refused even when one is set", await rejects(() => checkAdminLogin("admin", "")));
check("right owner password signs in", (await checkAdminLogin("owner@example.com", "correct-horse-battery")) === "owner@example.com");
check("'admin' shorthand with the right password signs in as the owner", (await checkAdminLogin("admin", "correct-horse-battery")) === "owner@example.com");
const failures = await db.prepare("SELECT COUNT(*)::int AS count FROM admin_login_failures WHERE email = ?").bind("owner@example.com").first<{ count: number }>();
check("a good sign-in clears the failure counter", failures?.count === 0);
check("unknown staff email with a password is refused", await rejects(() => checkAdminLogin("nobody@example.com", "correct-horse-battery")));

const failed = results.filter((result) => !result.pass);
for (const result of results) console.log(`${result.pass ? "PASS" : "FAIL"}  ${result.name}${result.detail && !result.pass ? `  (${result.detail})` : ""}`);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
