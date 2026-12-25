// SilkierStrands.com — legacy /author/* component.
// Author pages have been retired; the route is redirected to /about in
// netlify.toml and removed from the client router.
import { Redirect } from "wouter";

export default function AuthorPage() {
  return <Redirect to="/about" replace />;
}
