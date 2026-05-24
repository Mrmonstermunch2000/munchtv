# GitHub Actions + Cloudflare Pages Deployment Setup

This guide walks you through setting up automatic deployment to Cloudflare Pages using GitHub Actions.

## Prerequisites

1. **GitHub Repository**: Already set up at https://github.com/Mrmonstermunch2000/munchtv
2. **Cloudflare Account**: Sign up at https://dash.cloudflare.com (free tier available)

## Step 1: Create a Cloudflare Pages Project

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Navigate to **Pages** (left sidebar)
3. Click **Create a project** → **Connect to Git**
4. Select your GitHub account and authorize Cloudflare
5. Select the **munchtv** repository
6. Choose **main** or **master** branch for production deployments
7. Fill in the build settings:
   - **Build command**: `pnpm install --frozen-lockfile && pnpm exec tsc --build lib/api-client-react --force && PORT=5173 BASE_PATH=/ pnpm --filter "./artifacts/munch-tv" run build`
   - **Build output directory**: `artifacts/munch-tv/dist/public`
   - **Root directory**: `/`

## Step 2: Get Cloudflare API Credentials

1. Go to [Cloudflare API Tokens](https://dash.cloudflare.com/profile/api-tokens)
2. Click **Create Token**
3. Use the **"Edit Cloudflare Workers"** template (or create custom):
   - **Permissions**: 
     - `Account.Cloudflare Pages:Edit`
     - `Account.Cloudflare Pages:Read`
   - **Account Resources**: Select your account
4. Click **Continue to summary** → **Create Token**
5. **Copy the token** (you'll only see it once)

## Step 3: Get Your Cloudflare Account ID

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Right sidebar shows your **Account ID** (or API tokens page shows it)
3. Copy it

## Step 4: Add Secrets to GitHub Repository

1. Go to your GitHub repository: https://github.com/Mrmonstermunch2000/munchtv
2. Navigate to **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret** and add these secrets:

| Secret Name | Value |
|------------|-------|
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare Account ID |
| `CLOUDFLARE_API_TOKEN` | Your Cloudflare API Token |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Your Supabase anonymous key |
| `API_BASE_URL` | Your API backend URL (e.g., `https://api.munchtv.example.com`) |
| `TENANT_ID` | Default tenant ID (usually `default`) |

## Step 5: Configure Environment Variables in Cloudflare Pages

1. Go to your **Cloudflare Pages project** → **Settings** → **Environment variables**
2. Add these variables for production:
   - `BASE_PATH` = `/`
   - `PORT` = `5173`
   - `SUPABASE_URL` = Your Supabase URL
   - `SUPABASE_ANON_KEY` = Your Supabase anonymous key
   - `API_BASE_URL` = Your API backend URL
   - `TENANT_ID` = `default` (or your tenant ID)

## Step 6: Deploy

Once everything is set up:

1. Push changes to `master` or `main` branch:
   ```bash
   git add .
   git commit -m "Setup Cloudflare Pages deployment"
   git push origin master
   ```

2. GitHub Actions will automatically trigger and deploy to Cloudflare Pages

3. You can monitor deployments in:
   - **GitHub**: Repository → **Actions** tab
   - **Cloudflare**: Pages project → **Deployments** tab

## Troubleshooting

- **Build fails**: Check the GitHub Actions log for build errors
- **Deployment fails**: Verify API token has correct permissions and hasn't expired
- **Site not accessible**: Check Cloudflare Pages deployment status and ensure build output directory matches configuration
- **Environment variables not set**: Double-check secrets are added to both GitHub and Cloudflare Pages

## Additional Resources

- [Cloudflare Pages Documentation](https://developers.cloudflare.com/pages/)
- [Wrangler CLI Documentation](https://developers.cloudflare.com/workers/wrangler/)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)
