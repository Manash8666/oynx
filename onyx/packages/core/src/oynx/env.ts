export function readOynxEnv(name: `OYNX_${string}`, legacyName: `KILO_${string}`, env: NodeJS.ProcessEnv = process.env): string | undefined {
  return env[name] ?? env[legacyName]
}
