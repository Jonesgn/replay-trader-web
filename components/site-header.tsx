import { navigation } from "@/content/site";
import { Logo } from "./ui/logo";

export function SiteHeader() {
  return (
    <header>
      <nav aria-label="Main">
        <Logo />
        {navigation.map(({ label, href }) => (
          <a key={href} className="nav-link" href={href}>
            {label}
          </a>
        ))}
        <a className="btn btn-primary" href="#get">
          Get it for MT5
        </a>
      </nav>
    </header>
  );
}
