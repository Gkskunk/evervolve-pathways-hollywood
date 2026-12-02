# Protected Hollywood Pathways deployment

Run `npm ci` and `npm run build:protected-demo` with Node 22. The production build uses the React hash routes for intake, results, the provider directory, and saved plans. The Worker and Express app share the rules-based planner.

The Worker requires a D1 binding named `PLANS`, an asset binding named `ASSETS` with `run_worker_first = true`, and a service binding named `PHX` to the WAO directory. Initialize a dedicated demo database using `protected-demo/schema.sql`. Build before deploying with `wrangler.protected-demo.toml`. Set `DEMO_HASH` to the SHA-256 verifier of the demo password and `CONNECTOR_HASH` to the verifier of the dedicated MCP bearer credential through the deployment account. The human login uses the username `demo`.

Provider records carry an official source URL and a verification date. New plans use a browser-specific secure cookie, a private encrypted plan payload, and a 30-day read window. Removing a plan clears its encrypted payload and checklist. The resource directory is available through the authenticated `pathways_resources` MCP tool. Saved plans and intake details are accessible through the browser-owner API.

The Worker accepts same-origin JSON writes. Reusing an intake request ID with identical input returns the saved plan. Reusing the same request ID with different input returns HTTP 409.
