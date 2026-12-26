# Static delivery and search verification

## Build a portable copy

Run the build with no site environment variables to get relative links and a standalone file. A portable build intentionally omits absolute canonical links, sitemap and absolute social-image URLs. Double-click the standalone HTML file for offline play. Directory-style links on the companion site expect an HTTP static host. Run the development server to review them.

## Supply the deployment address

For a known production location, set SITE_URL to its complete HTTPS base URL, including its subdirectory. Alternatively set SITE_ORIGIN to the origin and BASE_PATH to the absolute path beginning and ending in slashes. Build again. The generator rejects unexpected protocols, credentials, query strings and fragments. The Pages workflow reads the configured GitHub Pages base URL, runs the full CI suite, builds with that URL, and deploys after every successful push to `main`. It can also be started from the Actions tab. In repository Settings → Pages, select GitHub Actions as the build and deployment source. Check the `github-pages` environment for approval rules if deployment waits for review.

The play route contains the full offline engine. The home page is ordinary HTML with a responsive browser capture and a user-started film. The site has no SPA fallback. Preserve directory indexes, serve the 404 document with HTTP status 404 and use short validation intervals for HTML. Configure the host to negotiate the generated gzip files only when it can set Content-Encoding and Vary correctly. GitHub Pages controls its own caching. The mobile lab report was obtained from the included loopback server.

The source archive can be downloaded from the site. It includes the selected media, verification code and documentation. It excludes development dependencies, temporary recordings and Git history. A separate repository package contains the history. Only publish source intended for public distribution.

The homepage, playable game, guide, scenarios, engine, mathematics, developer notes, changelog, FAQ, download and licensing pages have distinct titles, descriptions, canonical URLs and social previews. The build generates JSON-LD, `robots.txt` and an XML sitemap for a configured public URL. The GitHub Pages workflow supplies its actual base URL so a project subdirectory is preserved. A local audit checks each route, metadata, internal resources, mobile overflow and the 404 response before deployment.

## Search Console and Bing

1. After deployment, open the site directly and confirm that canonical and Open Graph URLs use the public host. Check a scenario, the mathematics page, the game, a missing URL and the XML sitemap.
2. Add the precise URL-prefix property in Google Search Console, or use a DNS-verified domain property if you control the domain. Complete the offered verification with the site owner. Keep any required verification file in the public directory during future builds.
3. Submit the deployed sitemap URL under Sitemaps. Use URL Inspection on a few representative pages and check for unintended noindex responses. A project subdirectory’s robots file does not control a separate host root. Submit the sitemap directly if you lack root control.
4. In Bing Webmaster Tools add and verify the same property, or use its Search Console import if appropriate. Check the sitemap entry and submit it if absent.
5. Review indexing errors and real-user performance after sufficient traffic exists. A successful local audit provides no evidence of public indexing, rankings or field INP.

Official references include [GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), [Google’s sitemap guide](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) and [Bing site verification](https://blogs.bing.com/webmaster/2019/9/Import-sites-from-Search-Console-to-Bing-Webmaster-Tools/).
