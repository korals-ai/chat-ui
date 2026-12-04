import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "react-router-dom";

import { fillLegalPlaceholders } from "@/lib/legalText";
import { content, product } from "@/lib/runtimeConfig";

// The legal pages are the provider's own text: markdown in its brand
// (brand.content.termsOfService / privacyPolicy), written in the Provider
// console. {legalEntity}-style placeholders take the brand's product values,
// so one text serves however the provider names itself. A provider with no
// text shows the not-published page.

export function TermsPage() {
  return <LegalPage title="Terms of Service" text={content().termsOfService} />;
}

export function PrivacyPage() {
  return <LegalPage title="Privacy Policy" text={content().privacyPolicy} />;
}

function LegalPage({ title, text }: { title: string; text: string }) {
  if (!text.trim()) return <LegalNotPublished title={title} />;
  return (
    <LegalLayout title={title}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Site paths (/terms, /privacy) stay in the app; the rest open
          // as plain links.
          a: ({ href, children }) =>
            href?.startsWith("/") && !href.startsWith("//") ? (
              <Link to={href}>{children}</Link>
            ) : (
              <a href={href}>{children}</a>
            ),
          h2: ({ children }) => (
            <h2 className="pt-2 text-base font-medium">{children}</h2>
          ),
        }}
      >
        {fillLegalPlaceholders(text, product())}
      </ReactMarkdown>
    </LegalLayout>
  );
}

function LegalNotPublished({ title }: { title: string }) {
  const p = product();
  return (
    <LegalLayout title={title} version="unpublished">
      <p>
        {title} for this deployment have not been published yet. Contact the
        operator
        {p.supportEmail ? (
          <>
            {" "}
            at <a href={`mailto:${p.supportEmail}`}>{p.supportEmail}</a>
          </>
        ) : null}{" "}
        for the terms that govern your use of this service.
      </p>
    </LegalLayout>
  );
}

function LegalLayout({
  title,
  version,
  children,
}: {
  title: string;
  /** Shown under the title; a provider's text carries its own. */
  version?: string;
  children: React.ReactNode;
}) {
  return (
    <div dir="auto" className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-6 border-b border-neutral-200 pb-4">
        <Link
          to="/"
          className="text-xs text-[var(--color-text-dim)] underline hover:no-underline"
        >
          &larr; Back
        </Link>
        <h1 className="mt-2 text-2xl font-medium">{title}</h1>
        {version && (
          <div className="mt-1 text-xs text-neutral-500">
            Version <code>{version}</code>
          </div>
        )}
      </header>
      <article className="space-y-3 text-sm leading-relaxed text-neutral-800 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:ps-6 [&_a]:text-blue-600 [&_a]:underline hover:[&_a]:no-underline [&_code]:rounded [&_code]:bg-neutral-100 [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs">
        {children}
      </article>
      <footer className="mt-12 border-t border-neutral-200 pt-4 text-xs text-neutral-500">
        <Link to="/terms" className="underline hover:no-underline">
          Terms of Service
        </Link>
        <span className="mx-2">&middot;</span>
        <Link to="/privacy" className="underline hover:no-underline">
          Privacy Policy
        </Link>
      </footer>
    </div>
  );
}
