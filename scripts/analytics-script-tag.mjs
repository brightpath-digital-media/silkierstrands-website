// Controls the optional Umami analytics <script> in client/index.html.
// The tag must only be emitted when both VITE_ANALYTICS_ENDPOINT and
// VITE_ANALYTICS_WEBSITE_ID are non-empty; otherwise Vite leaves literal
// %VITE_...% placeholders in the built HTML.

const ANALYTICS_SCRIPT_TAG_PATTERN =
  /[ \t]*<script\b[^>]*(?:%VITE_ANALYTICS_ENDPOINT%|%VITE_ANALYTICS_WEBSITE_ID%|\/umami)[^>]*>\s*<\/script>[ \t]*(?:\r?\n)?/g;

export function analyticsConfigured(env = {}) {
  const endpoint = env.VITE_ANALYTICS_ENDPOINT;
  const websiteId = env.VITE_ANALYTICS_WEBSITE_ID;
  return (
    typeof endpoint === "string" &&
    endpoint.trim() !== "" &&
    typeof websiteId === "string" &&
    websiteId.trim() !== ""
  );
}

export function transformAnalyticsScriptTag(html, env = {}) {
  if (analyticsConfigured(env)) return html;
  return html.replace(ANALYTICS_SCRIPT_TAG_PATTERN, "");
}
