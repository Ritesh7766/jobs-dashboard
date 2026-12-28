# Job Intelligence Dashboard

Static GitHub Pages frontend, separate from the private ETL repository.

1. Create a public GitHub repository named job-intelligence-dashboard.
2. Push **these files at its root**, on the main branch.
3. Settings → Pages → Build and deployment → Deploy from a branch → main, /(root).
4. Open https://YOUR-USERNAME.github.io/job-intelligence-dashboard/ after GitHub's first Pages deployment.

The backend workflow commits validated data/jobs.json into this repository.
The app reads only that static JSON. No API keys, SQL connection, server or Streamlit required.
Until the first pipeline run succeeds the empty state is intentional.

Only public job metadata is exported. Tracking is browser localStorage, not synced across devices.
Do not commit tokens, raw descriptions, application notes or private data.
