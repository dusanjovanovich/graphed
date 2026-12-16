import { RuleConfigSeverity, type UserConfig } from '@commitlint/types'

// Conventional Commits. The scope names the package or area; the release tool
// uses the types to pick version bumps and changelog sections.
const config: UserConfig = {
  extends: ['@commitlint/config-conventional'],
  // Dependabot writes its titles itself, capitalised ("build(deps): Bump x"),
  // and they become squash commits
  ignores: [(message) => /^build\(deps(-dev)?\): Bump /.test(message)],
  rules: {
    'scope-enum': [
      RuleConfigSeverity.Error,
      'always',
      [
        'engine',
        'tokens',
        'hooks',
        'ui',
        'viz',
        'web',
        'config',
        'ci',
        'docs',
        'deps',
        // Dependabot's, for dev dependencies
        'deps-dev',
        'release',
        'ai',
      ],
    ],
    'body-max-line-length': [RuleConfigSeverity.Warning, 'always', 100],
  },
}

export default config
