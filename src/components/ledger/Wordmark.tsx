import { Link } from "@tanstack/react-router";

export function Wordmark({ to = "/" }: { to?: "/" | "/libro" }) {
  return (
    <Link to={to} className="font-display text-2xl italic tracking-tight text-foreground">
      My money
    </Link>
  );
}
