import { ArrowUp } from 'lucide-react'
import { profile } from '@/lib/profile'

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-border/60">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <p>
          © 2027 {profile.fullName}. All rights reserved.
        </p>
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {profile.socials.map((social) => (
            <li key={social.label}>
              <a
                href={social.href}
                {...(social.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
                className="inline-block py-2 transition-colors hover:text-foreground"
              >
                {social.label}
              </a>
            </li>
          ))}
          <li>
            <a href="/privacy" className="inline-block py-2 transition-colors hover:text-foreground">
              Privacy
            </a>
          </li>
          <li>
            <a href="#top" className="group inline-flex py-2 items-center gap-1.5 transition-colors hover:text-foreground">
              Back to top
              <ArrowUp
                aria-hidden
                className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5"
              />
            </a>
          </li>
        </ul>
      </div>
    </footer>
  )
}
