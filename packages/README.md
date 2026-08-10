# Shared capabilities

Put reusable monorepo capabilities here, for example:

```text
packages/
  keyword-research/
  public-api/
  shared-config/
```

Products consume them through normal `workspace:*` dependencies. Add
`monoboard.capabilities` to a package when it should appear in MonoBoard's
Shared Capabilities page.
