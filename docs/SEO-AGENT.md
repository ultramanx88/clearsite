# SEO review workflow

The SEO review runs in GitHub Actions, not on the production VPS. It builds the
Astro site, checks the generated pages for common metadata and structure issues,
and optionally asks Gemini Flash-Lite for Thai-language recommendations. It
does not edit source files, publish content, or deploy the site.

## Configure Gemini

1. Create a Gemini API key in Google AI Studio.
2. In the GitHub repository, open **Settings → Secrets and variables → Actions**.
3. Add a repository secret named `GEMINI_API_KEY`. Never put the key in Astro
   code, a `PUBLIC_` variable, or a committed file.
4. Optionally add a repository variable named `GEMINI_MODEL`; the default is
   `gemini-3.1-flash-lite`.

The Gemini free tier has request limits and its current terms say submitted
content may be used to improve Google's products. The workflow sends only
metadata, headings, and a short excerpt from the generated public pages, plus
basic audit findings. Review the current [Gemini API pricing and data-use
terms](https://ai.google.dev/gemini-api/docs/pricing) before adding a key.

## Run and read a report

1. In GitHub, open **Actions → SEO review → Run workflow**.
2. When it completes, open the run and download the
   `clearsite-seo-report-*` artifact.

Without `GEMINI_API_KEY`, the workflow still creates the static SEO audit and
marks the AI section as skipped. The workflow is manual-only for now, so it
does not make recurring API calls or create recurring usage charges.

Search Console data is not connected in this first version. Recommendations
are based on the built site's public metadata and page text, not impressions,
clicks, or keyword positions.
