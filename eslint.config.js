// ESLint 10 flat config (CS-LINT-1). The rules are the ones the former
// `@oacore/eslint-config-react` 1.0.6 (airbnb 18 and airbnb-base 14 with
// eslint-config-prettier 6) gave every file under ESLint 7, generated from
// docs/upgrade/findings/baselines/eslint-resolved-config.*.json:
// 245 enabled rules, written out with their resolved options.
// Left out: prettier/prettier (Prettier runs on its own). Pinned to the
// ESLint 7 behaviour where ESLint 10 changed a default or the parser changed
// the AST:
// no-unused-vars, no-useless-computed-key, no-shadow-restricted-names,
// no-inner-declarations, no-constant-condition, class-methods-use-this,
// no-irregular-whitespace.
// import/no-cycle loses `disableScc` (an eslint-plugin-import 2.x option
// that eslint-plugin-import-x does not have). eslint-plugin-import-x is
// registered under the key `import`, so the rule names and the inline
// `eslint-disable` comments stay as they are. It lints .js and .jsx files
// outside .gitignore, as `eslint --ignore-path .gitignore --ext .js,.jsx .`
// did, and since CS-LINT-5 .ts and .tsx files with the same rules plus
// typescript-eslint `recommended` (no-explicit-any off, OD-48);
// @next/eslint-plugin-next `recommended` applies to all four. Findings of
// these on the existing code are bulk suppressions in
// eslint-suppressions.json. Never run with --fix (R-049).
const fs = require('fs')
const path = require('path')

const { defineConfig, globalIgnores } = require('eslint/config')
const nextPlugin = require('@next/eslint-plugin-next')
const globals = require('globals')
const tseslint = require('typescript-eslint')
const importPlugin = require('eslint-plugin-import-x')
const jsxA11y = require('eslint-plugin-jsx-a11y')
const react = require('eslint-plugin-react')
const reactHooks = require('eslint-plugin-react-hooks')

// .gitignore as ESLint 7's --ignore-path read it: a pattern with a slash
// before its end is anchored at the repository root, any other pattern
// matches at every depth; later lines win, `!` re-includes
const gitignore = fs
  .readFileSync(path.join(__dirname, '.gitignore'), 'utf8')
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => {
    const negated = line.startsWith('!')
    const pattern = negated ? line.slice(1) : line
    const anchored = pattern.replace(/\/$/, '').includes('/')
    const glob = anchored ? pattern.replace(/^\//, '') : `**/${pattern}`
    return negated ? `!${glob}` : glob
  })

// ESLint 10 removed rule-context methods that eslint-plugin-react 7.37.5
// still calls in one enabled rule (react/jsx-filename-extension:
// context.getFilename()); its rules get a context that has them again
const withContextMethods = (plugin) => ({
  ...plugin,
  rules: Object.fromEntries(
    Object.entries(plugin.rules).map(([name, rule]) => [
      name,
      {
        ...rule,
        create: (context) =>
          rule.create(
            Object.create(context, {
              getFilename: { value: () => context.filename },
              getPhysicalFilename: { value: () => context.physicalFilename },
              getSourceCode: { value: () => context.sourceCode },
            })
          ),
      },
    ])
  ),
})

// antd and @ant-design/icons resolve to their CommonJS builds by name and
// under lib/ (search/antd-imports below)
const ANTD_LIB_MESSAGE =
  'Import antd by path (antd/es/<component>, @ant-design/icons/es/icons/<Name>): the CommonJS build has its own cssinjs cache and contexts on the server.'
const ANTD_IMPORTS = {
  paths: ['antd', '@ant-design/icons', '@ant-design/cssinjs/lib'].map(
    (name) => ({ name, message: ANTD_LIB_MESSAGE })
  ),
  patterns: [
    {
      group: [
        'antd/lib',
        'antd/lib/*',
        '@ant-design/icons/lib',
        '@ant-design/icons/lib/*',
        '@ant-design/cssinjs/lib/*',
      ],
      message: ANTD_LIB_MESSAGE,
    },
  ],
}
// The design units ported in 7.1 (DU-02 to DU-21) and the antd units of 7.2
// (DU-21 ProgressSpinner on Spin, DU-13 DataProviderLogo on Avatar, DU-03
// Button on Button, DU-05 Link and BaseLink on Typography.Link, DU-04 Card
// on Card.Grid, DU-11 Popover on Popover, DU-06 Modal on Modal, DU-07 Form
// and TextField on Form and Input, DU-15 Fieldset on Radio.Group) come from
// components/, never from the package: the client
// resolves the vendored header.js to the DU-09 port while the server requires
// the package as an external, so a vendored import would render different
// modules and contexts on the server and the client (60 §8 trap 9). The names
// are banned on every package path, and the unit directories (default
// imports) are banned whole.
const DESIGN_PORTED_MESSAGE =
  'This design unit is ported (7.1) or on antd (7.2): import it from components/common or components/layout, never from @oacore/design.'
const DESIGN_PORTED_NAMES = [
  'Header',
  'useSearchBar',
  'DesignProvider',
  'DesignContext',
  'useDesignContext',
  'Select',
  'SelectOption',
  'Cookies',
  'CookiesProvider',
  'useCookie',
  'Footer',
  'LoadingBar',
  'Icon',
  'Logo',
  'AppBar',
  'MetadataList',
  'ExpandableList',
  'MathMarkdown',
  'Histoslider',
  'SearchResult',
  'ProgressSpinner',
  'DataProviderLogo',
  'Button',
  'Link',
  'BaseLink',
  'StyledLink',
  'Card',
  'Popover',
  'Modal',
  'Form',
  'TextField',
  'Fieldset',
]
const DESIGN_PORTED_DIRS = [
  'modules/header',
  'modules/select',
  'modules/search-result',
  'elements/app-bar',
  'elements/cookies',
  'elements/expandable-list',
  'elements/footer',
  'elements/histoslider',
  'elements/icon',
  'elements/loading-bar',
  'elements/math-markdown',
  'elements/metadata-list',
  'elements/progress-spinner',
  'elements/logo/logo',
  'elements/logo/data-provider',
  'elements/button',
  'elements/link',
  'elements/card',
  'modules/popover',
  'modules/modal',
  'elements/forms',
  'elements/fieldset',
  'context',
  'hooks/use-cookies',
].map((dir) => `@oacore/design/lib/${dir}`)
const RESTRICTED_IMPORTS = {
  paths: ANTD_IMPORTS.paths,
  patterns: [
    ...ANTD_IMPORTS.patterns,
    {
      regex: '^@oacore/design(/.*)?$',
      importNames: DESIGN_PORTED_NAMES,
      message: DESIGN_PORTED_MESSAGE,
    },
    {
      group: DESIGN_PORTED_DIRS.flatMap((dir) => [
        dir,
        `${dir}.js`,
        `${dir}/**`,
      ]),
      message: DESIGN_PORTED_MESSAGE,
    },
  ],
}
const HARNESS_DIRS = ['test/**', 'e2e/**', 'scripts/**', 'tools/**']

const coreRules = {
  'curly': ['error', 'multi-or-nest'],
  'eqeqeq': ['error', 'smart'],
  'function-call-argument-newline': ['error', 'consistent'],
  'max-len': [
    'error',
    {
      code: 80,
      tabWidth: 2,
      ignoreComments: false,
      ignoreTrailingComments: false,
      ignoreUrls: true,
      ignoreStrings: true,
      ignoreTemplateLiterals: true,
      ignoreRegExpLiterals: true,
    },
  ],
  'no-console': [
    'error',
    {
      allow: ['warn', 'error'],
    },
  ],
  'no-param-reassign': [
    'error',
    {
      props: false,
    },
  ],
  'no-plusplus': [
    'error',
    {
      allowForLoopAfterthoughts: true,
    },
  ],
  'arrow-body-style': ['error', 'as-needed'],
  'strict': ['error', 'never'],
  'constructor-super': ['error'],
  'no-class-assign': ['error'],
  'no-const-assign': ['error'],
  'no-dupe-class-members': ['error'],
  'no-new-symbol': ['error'],
  'no-this-before-super': ['error'],
  'no-useless-computed-key': [
    'error',
    {
      enforceForClassMembers: false,
    },
  ],
  'no-useless-constructor': ['error'],
  'no-useless-rename': [
    'error',
    {
      ignoreDestructuring: false,
      ignoreImport: false,
      ignoreExport: false,
    },
  ],
  'no-var': ['error'],
  'object-shorthand': [
    'error',
    'always',
    {
      ignoreConstructors: false,
      avoidQuotes: true,
    },
  ],
  'prefer-const': [
    'error',
    {
      destructuring: 'any',
      ignoreReadBeforeAssign: true,
    },
  ],
  'prefer-destructuring': [
    'error',
    {
      VariableDeclarator: {
        array: false,
        object: true,
      },
      AssignmentExpression: {
        array: true,
        object: false,
      },
    },
    {
      enforceForRenamedProperties: false,
    },
  ],
  'prefer-numeric-literals': ['error'],
  'prefer-rest-params': ['error'],
  'prefer-spread': ['error'],
  'prefer-template': ['error'],
  'require-yield': ['error'],
  'symbol-description': ['error'],
  'no-delete-var': ['error'],
  'no-label-var': ['error'],
  'no-restricted-globals': [
    'error',
    {
      name: 'isFinite',
      message:
        'Use Number.isFinite instead https://github.com/airbnb/javascript#standard-library--isfinite',
    },
    {
      name: 'isNaN',
      message:
        'Use Number.isNaN instead https://github.com/airbnb/javascript#standard-library--isnan',
    },
    'addEventListener',
    'blur',
    'close',
    'closed',
    'confirm',
    'defaultStatus',
    'defaultstatus',
    'event',
    'external',
    'find',
    'focus',
    'frameElement',
    'frames',
    'history',
    'innerHeight',
    'innerWidth',
    'length',
    'location',
    'locationbar',
    'menubar',
    'moveBy',
    'moveTo',
    'name',
    'onblur',
    'onerror',
    'onfocus',
    'onload',
    'onresize',
    'onunload',
    'open',
    'opener',
    'opera',
    'outerHeight',
    'outerWidth',
    'pageXOffset',
    'pageYOffset',
    'parent',
    'print',
    'removeEventListener',
    'resizeBy',
    'resizeTo',
    'screen',
    'screenLeft',
    'screenTop',
    'screenX',
    'screenY',
    'scroll',
    'scrollbars',
    'scrollBy',
    'scrollTo',
    'scrollX',
    'scrollY',
    'self',
    'status',
    'statusbar',
    'stop',
    'toolbar',
    'top',
  ],
  'no-shadow': ['error'],
  'no-shadow-restricted-names': [
    'error',
    {
      reportGlobalThis: false,
    },
  ],
  'no-undef': ['error'],
  'no-undef-init': ['error'],
  'no-unused-vars': [
    'error',
    {
      vars: 'all',
      args: 'after-used',
      ignoreRestSiblings: true,
      caughtErrors: 'none',
    },
  ],
  'no-use-before-define': [
    'error',
    {
      functions: true,
      classes: true,
      variables: true,
    },
  ],
  'camelcase': [
    'error',
    {
      properties: 'never',
      ignoreDestructuring: false,
      ignoreImports: false,
      ignoreGlobals: false,
    },
  ],
  'func-names': ['warn'],
  'lines-between-class-members': [
    'error',
    'always',
    {
      exceptAfterSingleLine: false,
    },
  ],
  'lines-around-directive': [
    'error',
    {
      before: 'always',
      after: 'always',
    },
  ],
  'new-cap': [
    'error',
    {
      newIsCap: true,
      newIsCapExceptions: [],
      capIsNew: false,
      capIsNewExceptions: ['Immutable.Map', 'Immutable.Set', 'Immutable.List'],
      properties: true,
    },
  ],
  'no-array-constructor': ['error'],
  'no-bitwise': ['error'],
  'no-continue': ['error'],
  'no-lonely-if': ['error'],
  'no-multi-assign': ['error'],
  'no-nested-ternary': ['error'],
  'no-new-object': ['error'],
  'no-restricted-syntax': [
    'error',
    {
      selector: 'ForInStatement',
      message:
        'for..in loops iterate over the entire prototype chain, which is virtually never what you want. Use Object.{keys,values,entries}, and iterate over the resulting array.',
    },
    {
      selector: 'ForOfStatement',
      message:
        'iterators/generators require regenerator-runtime, which is too heavyweight for this guide to allow them. Separately, loops should be avoided in favor of array iterations.',
    },
    {
      selector: 'LabeledStatement',
      message:
        'Labels are a form of GOTO; using them makes code confusing and hard to maintain and understand.',
    },
    {
      selector: 'WithStatement',
      message:
        '`with` is disallowed in strict mode because it makes code impossible to predict and optimize.',
    },
  ],
  'no-underscore-dangle': [
    'error',
    {
      allow: [],
      allowAfterThis: false,
      allowAfterSuper: false,
      enforceInMethodNames: true,
      allowAfterThisConstructor: false,
      allowFunctionParams: true,
    },
  ],
  'no-unneeded-ternary': [
    'error',
    {
      defaultAssignment: false,
    },
  ],
  'one-var': ['error', 'never'],
  'operator-assignment': ['error', 'always'],
  'prefer-object-spread': ['error'],
  'spaced-comment': [
    'error',
    'always',
    {
      line: {
        exceptions: ['-', '+'],
        markers: ['=', '!', '/'],
      },
      block: {
        exceptions: ['-', '+'],
        markers: ['=', '!', ':', '::'],
        balanced: true,
      },
    },
  ],
  'global-require': ['error'],
  'no-buffer-constructor': ['error'],
  'no-new-require': ['error'],
  'no-path-concat': ['error'],
  'for-direction': ['error'],
  'getter-return': [
    'error',
    {
      allowImplicit: true,
    },
  ],
  'no-async-promise-executor': ['error'],
  'no-await-in-loop': ['error'],
  'no-compare-neg-zero': ['error'],
  'no-cond-assign': ['error', 'always'],
  'no-constant-condition': [
    'warn',
    {
      checkLoops: 'all',
    },
  ],
  'no-control-regex': ['error'],
  'no-debugger': ['error'],
  'no-dupe-args': ['error'],
  'no-dupe-keys': ['error'],
  'no-duplicate-case': ['error'],
  'no-empty': ['error'],
  'no-empty-character-class': ['error'],
  'no-ex-assign': ['error'],
  'no-extra-boolean-cast': ['error'],
  'no-func-assign': ['error'],
  'no-inner-declarations': [
    'error',
    'functions',
    {
      blockScopedFunctions: 'disallow',
    },
  ],
  'no-invalid-regexp': ['error'],
  'no-irregular-whitespace': [
    'error',
    {
      skipJSXText: true,
    },
  ],
  'no-misleading-character-class': ['error'],
  'no-obj-calls': ['error'],
  'no-prototype-builtins': ['error'],
  'no-regex-spaces': ['error'],
  'no-sparse-arrays': ['error'],
  'no-template-curly-in-string': ['error'],
  'no-unreachable': ['error'],
  'no-unsafe-finally': ['error'],
  'no-unsafe-negation': ['error'],
  'use-isnan': ['error'],
  'valid-typeof': [
    'error',
    {
      requireStringLiterals: true,
    },
  ],
  'array-callback-return': [
    'error',
    {
      allowImplicit: true,
      checkForEach: false,
    },
  ],
  'block-scoped-var': ['error'],
  'class-methods-use-this': [
    'error',
    {
      exceptMethods: [],
      enforceForClassFields: false,
    },
  ],
  'consistent-return': ['error'],
  'default-case': [
    'error',
    {
      commentPattern: '^no default$',
    },
  ],
  'dot-notation': [
    'error',
    {
      allowKeywords: true,
      allowPattern: '',
    },
  ],
  'guard-for-in': ['error'],
  'max-classes-per-file': ['error', 1],
  'no-alert': ['warn'],
  'no-caller': ['error'],
  'no-case-declarations': ['error'],
  'no-else-return': [
    'error',
    {
      allowElseIf: false,
    },
  ],
  'no-empty-function': [
    'error',
    {
      allow: ['arrowFunctions', 'functions', 'methods'],
    },
  ],
  'no-empty-pattern': ['error'],
  'no-eval': ['error'],
  'no-extend-native': ['error'],
  'no-extra-bind': ['error'],
  'no-extra-label': ['error'],
  'no-fallthrough': ['error'],
  'no-global-assign': [
    'error',
    {
      exceptions: [],
    },
  ],
  'no-implied-eval': ['error'],
  'no-iterator': ['error'],
  'no-labels': [
    'error',
    {
      allowLoop: false,
      allowSwitch: false,
    },
  ],
  'no-lone-blocks': ['error'],
  'no-loop-func': ['error'],
  'no-multi-str': ['error'],
  'no-new': ['error'],
  'no-new-func': ['error'],
  'no-new-wrappers': ['error'],
  'no-octal': ['error'],
  'no-octal-escape': ['error'],
  'no-proto': ['error'],
  'no-redeclare': ['error'],
  'no-restricted-properties': [
    'error',
    {
      object: 'arguments',
      property: 'callee',
      message: 'arguments.callee is deprecated',
    },
    {
      object: 'global',
      property: 'isFinite',
      message: 'Please use Number.isFinite instead',
    },
    {
      object: 'self',
      property: 'isFinite',
      message: 'Please use Number.isFinite instead',
    },
    {
      object: 'window',
      property: 'isFinite',
      message: 'Please use Number.isFinite instead',
    },
    {
      object: 'global',
      property: 'isNaN',
      message: 'Please use Number.isNaN instead',
    },
    {
      object: 'self',
      property: 'isNaN',
      message: 'Please use Number.isNaN instead',
    },
    {
      object: 'window',
      property: 'isNaN',
      message: 'Please use Number.isNaN instead',
    },
    {
      property: '__defineGetter__',
      message: 'Please use Object.defineProperty instead.',
    },
    {
      property: '__defineSetter__',
      message: 'Please use Object.defineProperty instead.',
    },
    {
      object: 'Math',
      property: 'pow',
      message: 'Use the exponentiation operator (**) instead.',
    },
  ],
  'no-return-assign': ['error', 'always'],
  'no-return-await': ['error'],
  'no-script-url': ['error'],
  'no-self-assign': [
    'error',
    {
      props: true,
    },
  ],
  'no-self-compare': ['error'],
  'no-sequences': ['error'],
  'no-throw-literal': ['error'],
  'no-unused-expressions': [
    'error',
    {
      allowShortCircuit: false,
      allowTernary: false,
      allowTaggedTemplates: false,
      enforceForJSX: false,
    },
  ],
  'no-unused-labels': ['error'],
  'no-useless-catch': ['error'],
  'no-useless-concat': ['error'],
  'no-useless-escape': ['error'],
  'no-useless-return': ['error'],
  'no-void': ['error'],
  'no-with': ['error'],
  'prefer-promise-reject-errors': [
    'error',
    {
      allowEmptyReject: true,
    },
  ],
  'radix': ['error'],
  'vars-on-top': ['error'],
  'yoda': ['error'],
}

const importRules = {
  'import/order': [
    'error',
    {
      'groups': ['builtin', 'external', ['parent', 'sibling'], 'index'],
      'newlines-between': 'always',
      'distinctGroup': true,
      'named': false,
      'warnOnUnassignedImports': false,
    },
  ],
  'import/no-unresolved': [
    'error',
    {
      commonjs: true,
      caseSensitive: true,
      caseSensitiveStrict: false,
    },
  ],
  'import/named': ['error'],
  'import/export': ['error'],
  'import/no-named-as-default': ['error'],
  'import/no-named-as-default-member': ['error'],
  'import/no-extraneous-dependencies': [
    'error',
    {
      devDependencies: [
        'test/**',
        'tests/**',
        'spec/**',
        '**/__tests__/**',
        '**/__mocks__/**',
        'test.{js,jsx}',
        'test-*.{js,jsx}',
        '**/*{.,_}{test,spec}.{js,jsx}',
        '**/jest.config.js',
        '**/jest.setup.js',
        '**/vue.config.js',
        '**/webpack.config.js',
        '**/webpack.config.*.js',
        '**/rollup.config.js',
        '**/rollup.config.*.js',
        '**/gulpfile.js',
        '**/gulpfile.*.js',
        '**/Gruntfile{,.js}',
        '**/protractor.conf.js',
        '**/protractor.conf.*.js',
        '**/karma.conf.js',
      ],
      optionalDependencies: false,
    },
  ],
  'import/no-mutable-exports': ['error'],
  'import/no-amd': ['error'],
  'import/first': ['error'],
  'import/no-duplicates': ['error'],
  'import/extensions': [
    'error',
    'ignorePackages',
    {
      js: 'never',
      mjs: 'never',
      jsx: 'never',
      ts: 'never',
      tsx: 'never',
    },
  ],
  'import/newline-after-import': ['error'],
  'import/prefer-default-export': ['error'],
  'import/no-absolute-path': ['error'],
  'import/no-dynamic-require': ['error'],
  'import/no-webpack-loader-syntax': ['error'],
  'import/no-named-default': ['error'],
  'import/no-self-import': ['error'],
  'import/no-cycle': [
    'error',
    {
      maxDepth: '∞',
      ignoreExternal: false,
      allowUnsafeDynamicCyclicDependency: false,
    },
  ],
  'import/no-useless-path-segments': [
    'error',
    {
      commonjs: true,
    },
  ],
}

const reactRules = {
  'react/prop-types': [
    'error',
    {
      skipUndeclared: true,
      ignore: ['children', 'class', 'className', 'id', 'tag'],
    },
  ],
  'react/state-in-constructor': ['error', 'never'],
  'react/forbid-prop-types': [
    'error',
    {
      forbid: ['any', 'array', 'object'],
      checkContextTypes: true,
      checkChildContextTypes: true,
    },
  ],
  'react/jsx-boolean-value': [
    'error',
    'never',
    {
      always: [],
    },
  ],
  'react/jsx-no-bind': [
    'error',
    {
      ignoreRefs: true,
      allowArrowFunctions: true,
      allowFunctions: false,
      allowBind: false,
      ignoreDOMComponents: true,
    },
  ],
  'react/jsx-no-duplicate-props': [
    'error',
    {
      ignoreCase: true,
    },
  ],
  'react/jsx-no-undef': ['error'],
  'react/jsx-pascal-case': [
    'error',
    {
      allowAllCaps: true,
      ignore: [],
    },
  ],
  'react/jsx-uses-react': ['error'],
  'react/jsx-uses-vars': ['error'],
  'react/no-danger': ['warn'],
  'react/no-deprecated': ['error'],
  'react/no-did-update-set-state': ['error'],
  'react/no-will-update-set-state': ['error'],
  'react/no-is-mounted': ['error'],
  'react/no-string-refs': ['error'],
  'react/no-unknown-property': ['error'],
  'react/prefer-es6-class': ['error', 'always'],
  'react/prefer-stateless-function': [
    'error',
    {
      ignorePureComponents: true,
    },
  ],
  'react/react-in-jsx-scope': ['error'],
  'react/require-render-return': ['error'],
  'react/self-closing-comp': ['error'],
  'react/sort-comp': [
    'error',
    {
      order: [
        'static-variables',
        'static-methods',
        'instance-variables',
        'lifecycle',
        '/^handle.+$/',
        '/^on.+$/',
        'getters',
        'setters',
        '/^(get|set)(?!(InitialState$|DefaultProps$|ChildContext$)).+$/',
        'instance-methods',
        'everything-else',
        'rendering',
      ],
      groups: {
        lifecycle: [
          'displayName',
          'propTypes',
          'contextTypes',
          'childContextTypes',
          'mixins',
          'statics',
          'defaultProps',
          'constructor',
          'getDefaultProps',
          'getInitialState',
          'state',
          'getChildContext',
          'getDerivedStateFromProps',
          'componentWillMount',
          'UNSAFE_componentWillMount',
          'componentDidMount',
          'componentWillReceiveProps',
          'UNSAFE_componentWillReceiveProps',
          'shouldComponentUpdate',
          'componentWillUpdate',
          'UNSAFE_componentWillUpdate',
          'getSnapshotBeforeUpdate',
          'componentDidUpdate',
          'componentDidCatch',
          'componentWillUnmount',
        ],
        rendering: ['/^render.+$/', 'render'],
      },
    },
  ],
  'react/jsx-no-target-blank': [
    'error',
    {
      enforceDynamicLinks: 'always',
      links: true,
      forms: false,
    },
  ],
  'react/jsx-filename-extension': [
    'error',
    {
      extensions: ['.jsx'],
    },
  ],
  'react/jsx-no-comment-textnodes': ['error'],
  'react/no-render-return-value': ['error'],
  'react/no-find-dom-node': ['error'],
  'react/no-danger-with-children': ['error'],
  'react/no-unused-prop-types': [
    'error',
    {
      customValidators: [],
      skipShapeProps: true,
    },
  ],
  'react/style-prop-object': ['error'],
  'react/no-unescaped-entities': ['error'],
  'react/no-children-prop': ['error'],
  'react/no-array-index-key': ['error'],
  'react/require-default-props': [
    'error',
    {
      forbidDefaultForRequired: true,
    },
  ],
  'react/forbid-foreign-prop-types': [
    'warn',
    {
      allowInPropTypes: true,
    },
  ],
  'react/void-dom-elements-no-children': ['error'],
  'react/default-props-match-prop-types': [
    'error',
    {
      allowRequiredDefaults: false,
    },
  ],
  'react/no-redundant-should-component-update': ['error'],
  'react/no-unused-state': ['error'],
  'react/no-typos': ['error'],
  'react/jsx-curly-brace-presence': [
    'error',
    {
      props: 'never',
      children: 'never',
    },
  ],
  'react/destructuring-assignment': ['error', 'always'],
  'react/no-access-state-in-setstate': ['error'],
  'react/button-has-type': [
    'error',
    {
      button: true,
      submit: true,
      reset: false,
    },
  ],
  'react/no-this-in-sfc': ['error'],
  'react/jsx-fragments': ['error', 'syntax'],
  'react/static-property-placement': ['error', 'property assignment'],
}

const jsxA11yRules = {
  'jsx-a11y/anchor-has-content': [
    'error',
    {
      components: [],
    },
  ],
  'jsx-a11y/aria-role': [
    'error',
    {
      ignoreNonDOM: false,
    },
  ],
  'jsx-a11y/aria-props': ['error'],
  'jsx-a11y/aria-proptypes': ['error'],
  'jsx-a11y/aria-unsupported-elements': ['error'],
  'jsx-a11y/alt-text': [
    'error',
    {
      'elements': ['img', 'object', 'area', 'input[type="image"]'],
      'img': [],
      'object': [],
      'area': [],
      'input[type="image"]': [],
    },
  ],
  'jsx-a11y/img-redundant-alt': ['error'],
  'jsx-a11y/label-has-associated-control': [
    'error',
    {
      labelComponents: [],
      labelAttributes: [],
      controlComponents: [],
      assert: 'both',
      depth: 25,
    },
  ],
  'jsx-a11y/control-has-associated-label': [
    'error',
    {
      labelAttributes: ['label'],
      controlComponents: [],
      ignoreElements: [
        'audio',
        'canvas',
        'embed',
        'input',
        'textarea',
        'tr',
        'video',
      ],
      ignoreRoles: [
        'grid',
        'listbox',
        'menu',
        'menubar',
        'radiogroup',
        'row',
        'tablist',
        'toolbar',
        'tree',
        'treegrid',
      ],
      depth: 5,
    },
  ],
  'jsx-a11y/mouse-events-have-key-events': ['error'],
  'jsx-a11y/no-access-key': ['error'],
  'jsx-a11y/interactive-supports-focus': ['error'],
  'jsx-a11y/role-has-required-aria-props': ['error'],
  'jsx-a11y/role-supports-aria-props': ['error'],
  'jsx-a11y/tabindex-no-positive': ['error'],
  'jsx-a11y/heading-has-content': [
    'error',
    {
      components: [''],
    },
  ],
  'jsx-a11y/html-has-lang': ['error'],
  'jsx-a11y/lang': ['error'],
  'jsx-a11y/no-distracting-elements': [
    'error',
    {
      elements: ['marquee', 'blink'],
    },
  ],
  'jsx-a11y/scope': ['error'],
  'jsx-a11y/click-events-have-key-events': ['error'],
  'jsx-a11y/no-static-element-interactions': [
    'error',
    {
      handlers: [
        'onClick',
        'onMouseDown',
        'onMouseUp',
        'onKeyPress',
        'onKeyDown',
        'onKeyUp',
      ],
    },
  ],
  'jsx-a11y/no-noninteractive-element-interactions': [
    'error',
    {
      handlers: [
        'onClick',
        'onMouseDown',
        'onMouseUp',
        'onKeyPress',
        'onKeyDown',
        'onKeyUp',
      ],
    },
  ],
  'jsx-a11y/aria-activedescendant-has-tabindex': ['error'],
  'jsx-a11y/iframe-has-title': ['error'],
  'jsx-a11y/no-autofocus': [
    'error',
    {
      ignoreNonDOM: true,
    },
  ],
  'jsx-a11y/no-redundant-roles': ['error'],
  'jsx-a11y/media-has-caption': [
    'error',
    {
      audio: [],
      video: [],
      track: [],
    },
  ],
  'jsx-a11y/no-interactive-element-to-noninteractive-role': [
    'error',
    {
      tr: ['none', 'presentation'],
    },
  ],
  'jsx-a11y/no-noninteractive-element-to-interactive-role': [
    'error',
    {
      ul: [
        'listbox',
        'menu',
        'menubar',
        'radiogroup',
        'tablist',
        'tree',
        'treegrid',
      ],
      ol: [
        'listbox',
        'menu',
        'menubar',
        'radiogroup',
        'tablist',
        'tree',
        'treegrid',
      ],
      li: ['menuitem', 'option', 'row', 'tab', 'treeitem'],
      table: ['grid'],
      td: ['gridcell'],
    },
  ],
  'jsx-a11y/no-noninteractive-tabindex': [
    'error',
    {
      tags: [],
      roles: ['tabpanel'],
    },
  ],
  'jsx-a11y/anchor-is-valid': [
    'error',
    {
      components: ['Link'],
      specialLink: ['to'],
      aspects: ['noHref', 'invalidHref', 'preferButton'],
    },
  ],
}

const w1 = {
  languageOptions: {
    parser: tseslint.parser,
    ecmaVersion: 2018,
    sourceType: 'module',
    parserOptions: {
      ecmaFeatures: { jsx: true },
    },
    globals: {
      ...globals.browser,
      ...globals.es2015,
      ...globals.node,
    },
  },
  linterOptions: {
    reportUnusedDisableDirectives: 'error',
  },
  plugins: {
    'import': importPlugin,
    'jsx-a11y': withContextMethods(jsxA11y),
    'react': withContextMethods(react),
    'react-hooks': reactHooks,
  },
  settings: {
    'import-x/ignore': [
      'design/index.js$',
      '\\.(coffee|scss|css|less|hbs|svg|json)$',
    ],
    'import-x/resolver': {
      node: {
        paths: ['.'],
        extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
      },
    },
    'import-x/extensions': ['.js', '.mjs', '.jsx', '.ts', '.tsx'],
    'import-x/core-modules': [],
    'react': {
      pragma: 'React',
      version: 'detect',
    },
    'propWrapperFunctions': ['forbidExtraProps', 'exact', 'Object.freeze'],
  },
  rules: {
    ...coreRules,
    ...importRules,
    ...reactRules,
    ...jsxA11yRules,
    // rules-of-hooks only (CS-LINT-2, Q-047): its five findings on the
    // existing code are bulk suppressions in eslint-suppressions.json and
    // the source stays as it is; exhaustive-deps and the React Compiler
    // rules stay off
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'off',
  },
}

module.exports = defineConfig([
  globalIgnores(
    [
      ...gitignore,
      // ESLint 7 skipped dotfiles and dot-directories by default
      '**/.*',
      // ESLint 7 linted only --ext .js,.jsx
      '**/*.mjs',
      '**/*.cjs',
      // data/** is ignored by .gitignore already; vendored third-party files
      // stay unlinted (CS-W0-12)
      'data/**',
      'vendor/**',
      // the copy of Next 10.2.3's built-in error page stays as Next wrote it
      // (CS-N11-9)
      'pages/_error.tsx',
      // generated by Next on every build and kept as it writes it
      'next-env.d.ts',
    ],
    'Not linted'
  ),
  {
    name: 'search/javascript',
    files: ['**/*.js', '**/*.jsx'],
    ...w1,
  },
  {
    // the W1 rules plus typescript-eslint recommended (CS-LINT-5)
    name: 'search/typescript',
    files: ['**/*.ts', '**/*.tsx'],
    ...w1,
    plugins: {
      ...w1.plugins,
      ...tseslint.configs.base.plugins,
    },
    rules: {
      ...w1.rules,
      ...tseslint.configs.eslintRecommended.rules,
      ...tseslint.configs.recommended.at(-1).rules,
      '@typescript-eslint/no-explicit-any': 'off',
      'react/jsx-filename-extension': [
        'error',
        {
          extensions: ['.jsx', '.tsx'],
        },
      ],
    },
  },
  {
    // @next/eslint-plugin-next recommended (CS-LINT-5; `next lint` is gone
    // in Next 16), its warnings raised to errors: ESLint bulk-suppresses
    // errors only, and the findings on the existing code are suppressed
    ...nextPlugin.configs.recommended,
    files: ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx'],
    rules: Object.fromEntries(
      Object.keys(nextPlugin.configs.recommended.rules).map((rule) => [
        rule,
        'error',
      ])
    ),
  },
  {
    // antd value imports by path only (7.0 review): the server bundles
    // antd/es/<component> and @ant-design/icons/es/icons/<Name> with the one
    // cssinjs copy the providers use, but would require the CommonJS builds
    // behind `antd` and `@ant-design/icons` (and every lib/ path), with their
    // own cssinjs cache and contexts: no SSR styles, no theme, no layer.
    // Type imports stay allowed. The same rule bans the 7.1 design ports'
    // package paths (DESIGN_PORTED_NAMES above).
    name: 'search/antd-imports',
    files: ['**/*.js', '**/*.jsx'],
    ignores: HARNESS_DIRS,
    rules: { 'no-restricted-imports': ['error', RESTRICTED_IMPORTS] },
  },
  {
    name: 'search/antd-imports-typescript',
    files: ['**/*.ts', '**/*.tsx'],
    ignores: HARNESS_DIRS,
    plugins: tseslint.configs.base.plugins,
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: RESTRICTED_IMPORTS.paths.map((p) => ({
            ...p,
            allowTypeImports: true,
          })),
          patterns: RESTRICTED_IMPORTS.patterns.map((p) => ({
            ...p,
            allowTypeImports: true,
          })),
        },
      ],
    },
  },
  {
    // the override the former @oacore/eslint-config-base gave config files
    name: 'search/config-files',
    files: ['**/*.config.js'],
    rules: {
      'import/no-extraneous-dependencies': [
        'error',
        {
          devDependencies: true,
        },
      ],
    },
  },
  {
    // Test harness (40 §7 rule 7): Jest and Node globals, test-only
    // devDependency imports, and the patterns the harness relies on (require
    // inside jest.isolateModules, loops in table tests); production code is
    // unchanged
    name: 'search/test-harness',
    files: ['test/**/*.js', 'test/**/*.jsx', 'e2e/**/*.js', 'jest.config.js'],
    languageOptions: {
      globals: {
        ...globals.jest,
        ...globals.node,
      },
    },
    rules: {
      'import/no-extraneous-dependencies': 'off',
      'global-require': 'off',
      'import/no-dynamic-require': 'off',
      'no-restricted-syntax': 'off',
      'no-plusplus': 'off',
      'no-bitwise': 'off',
      'max-len': [
        'error',
        {
          code: 80,
          ignoreStrings: true,
          ignoreTemplateLiterals: true,
          ignoreRegExpLiterals: true,
          ignoreUrls: true,
        },
      ],
    },
  },
])
