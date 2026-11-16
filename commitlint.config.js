export default {
    extends: ['@commitlint/config-conventional'],
    rules: { 'scope-empty': [2, 'never'],
        'type-enum': [2, 'always',
            ['feat', 'fix', 'docs', 'chore', 'test', 'refactor', 'style']],
        'subject-max-length': [2, 'always', 72],
    },
};