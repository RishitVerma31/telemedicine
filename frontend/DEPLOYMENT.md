# GitHub Pages deployment

The frontend is deployed from the `main` branch by `.github/workflows/deploy-frontend.yml`.
The site URL for this repository is `https://rishitverma31.github.io/telemedicine/`.

## Enable deployment

1. In the GitHub repository, open **Settings → Pages** and set the build source to **GitHub Actions**.
2. Push a commit to `main`, or run **Deploy frontend to GitHub Pages** from the **Actions** tab.
3. After the workflow succeeds, open the URL shown in the workflow's deployment environment.

The workflow builds the app with the repository subpath and publishes a `404.html` fallback so
client-side routes also load when opened directly or refreshed.

## Connect a backend

GitHub Pages hosts static files only; it does not host the API or Socket.IO server. To enable
backend-backed features, deploy the backend separately with HTTPS and add these repository
variables under **Settings → Secrets and variables → Actions → Variables**:

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | Backend API URL, including `/api` (for example, `https://api.example.com/api`) |
| `VITE_SOCKET_URL` | Backend origin used by Socket.IO (for example, `https://api.example.com`) |

These values are compiled into public browser code; do not put credentials or private keys in
them. Configure the backend's CORS settings to allow the Pages site origin.
