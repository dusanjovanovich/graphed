// Where the code lives, from the build's environment (VITE_REPO_URL). Null
// until the repository is public: the landing page hides its link until then.
const repo: string = import.meta.env.VITE_REPO_URL ?? ''
export const REPO_URL: string | null = repo === '' ? null : repo

// The name: "Graphed" in prose and titles, the lowercase wordmark in the
// top bars. A proper name, so the same in every language.
export const BRAND = 'Graphed'
export const WORDMARK = 'graphed'
