export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    const { validateServerStartup } = await import("@/lib/server/env");
    validateServerStartup();
  }
}
