// The app's stored keys, namespaced and versioned: bump the version when
// the stored shape changes, and old values are simply ignored.
export function storageKey(name: string, version = 1): string {
  return `graphed:${name}:v${version}`
}
