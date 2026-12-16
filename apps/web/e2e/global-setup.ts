import type { FullConfig } from '@playwright/test'

// A server already listening on the preview's port is reused, so make sure
// it's this app's: another project's preview left running there would
// otherwise take every test, and hundreds would fail for no reason of ours.
export default async function globalSetup(config: FullConfig) {
  const origin = config.webServer?.url
  if (!origin) return
  const html = await (await fetch(origin)).text()
  if (!/<title>[^<]*Graphed/.test(html))
    throw new Error(
      `${origin} answers with another app, not Graphed's preview. Stop whatever runs on that port and rerun.`,
    )
}
