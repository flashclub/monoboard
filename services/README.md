# API products

Create each independently deployable API in its own folder:

```text
services/
  analytics-api/
    package.json
    src/
```

Each service owns its development, build, test, and deploy scripts. API
projects are inferred from this directory, or can declare
`monoboard.category: "api"` explicitly.
