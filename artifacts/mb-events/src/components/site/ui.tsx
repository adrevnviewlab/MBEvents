import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';

export function Label({ children }: { children: ReactNode }) {
  return <span className="text-[11px] font-extrabold uppercase tracking-[.12em] text-[var(--mb-muted)]">{children}</span>;
}

export function Field({
  label,
  value,
  onChange,
  testId,
  type = 'text',
  required = false,
  placeholder = '',
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  testId: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <Label>{label}</Label>
      <input
        data-testid={testId}
        required={required}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete ?? (type === 'email' ? 'email' : type === 'tel' ? 'tel' : undefined)}
        className="mt-2 h-12 w-full rounded-xl border border-[var(--mb-glass-border)] bg-[var(--mb-glass)] px-4 text-sm text-[var(--mb-ivory)] outline-none backdrop-blur-md placeholder:text-[var(--mb-muted)] focus:border-[var(--mb-champagne)] focus:ring-1 focus:ring-[var(--mb-champagne)]"
      />
    </label>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  testId,
  options,
  empty,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  testId: string;
  options: readonly string[];
  empty: string;
}) {
  return (
    <label className="block">
      <Label>{label}</Label>
      <select
        data-testid={testId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 h-12 w-full rounded-xl border border-[var(--mb-glass-border)] bg-[var(--mb-charcoal)] px-3 text-sm text-[var(--mb-ivory)] outline-none focus:border-[var(--mb-champagne)] focus:ring-1 focus:ring-[var(--mb-champagne)]"
      >
        <option value="">{empty}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Visually hidden honeypot — leave empty. */
export function HoneypotField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
      Website
      <input
        tabIndex={-1}
        autoComplete="off"
        name="website"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function Button({
  children,
  onClick,
  variant = 'dark',
  type = 'button',
  className = '',
  testId,
  showArrow = true,
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'dark' | 'red' | 'light' | 'outline' | 'ghost';
  type?: 'button' | 'submit';
  className?: string;
  testId: string;
  showArrow?: boolean;
  disabled?: boolean;
}) {
  const variants = {
    dark: 'bg-[var(--mb-ivory)] text-[var(--mb-ink)] hover:bg-[var(--mb-champagne)] focus-visible:ring-[var(--mb-champagne)]',
    red: 'bg-[var(--mb-champagne)] text-[var(--mb-ink)] hover:bg-[var(--mb-ivory)] focus-visible:ring-[var(--mb-champagne)]',
    light: 'bg-[var(--mb-champagne)] text-[var(--mb-ink)] hover:bg-[var(--mb-ivory)]',
    outline: 'border border-[var(--mb-glass-border)] bg-[var(--mb-glass)] text-[var(--mb-ivory)] backdrop-blur-md hover:border-[var(--mb-champagne)] hover:bg-[var(--mb-glass-strong)] hover:text-[var(--mb-champagne)]',
    ghost: 'border border-[var(--mb-glass-border)] bg-transparent text-[var(--mb-ivory)] hover:border-[var(--mb-champagne)] hover:bg-[var(--mb-glass)] hover:text-[var(--mb-champagne)]',
  } as const;

  return (
    <motion.button
      data-testid={testId}
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileHover={disabled ? undefined : { y: -2, scale: 1.03 }}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 420, damping: 17, mass: 0.8 }}
      className={`group inline-flex items-center justify-center gap-3 rounded-full px-6 py-3.5 text-[11px] font-extrabold uppercase tracking-[.16em] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--mb-ink)] disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {children}
      {showArrow && <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />}
    </motion.button>
  );
}

export function SectionEyebrow({ children, tone = 'gold' }: { children: ReactNode; tone?: 'crimson' | 'gold' | 'ink' | 'red' | 'navy' }) {
  const resolved = tone === 'red' ? 'crimson' : tone === 'navy' ? 'ink' : tone;
  const color =
    resolved === 'gold'
      ? 'text-[var(--mb-champagne)]'
      : resolved === 'ink'
        ? 'text-[var(--mb-ink)]/65'
        : 'text-[var(--mb-crimson)]';
  const rule =
    resolved === 'gold'
      ? 'bg-[var(--mb-champagne)]'
      : resolved === 'ink'
        ? 'bg-[var(--mb-ink)]/45'
        : 'bg-[var(--mb-crimson)]';
  return (
    <p className={`flex items-center gap-3 font-mono text-[11px] uppercase tracking-[.18em] ${color}`}>
      <span className={`h-px w-8 ${rule}`} aria-hidden />
      {children}
    </p>
  );
}

const linkButtonVariants = {
  gold: 'bg-[var(--mb-champagne)] text-[var(--mb-ink)] hover:bg-[var(--mb-ivory)]',
  outline:
    'border border-[var(--mb-glass-border)] bg-[var(--mb-glass)] text-[var(--mb-ivory)] backdrop-blur-md hover:border-[var(--mb-champagne)] hover:text-[var(--mb-champagne)]',
} as const;

/** A link that looks like a Button. */
export function LinkButton({
  href,
  children,
  testId,
  variant = 'outline',
  className = '',
}: {
  href: string;
  children: ReactNode;
  testId?: string;
  variant?: keyof typeof linkButtonVariants;
  className?: string;
}) {
  return (
    <Link
      href={href}
      data-testid={testId}
      className={`group inline-flex items-center justify-center gap-3 rounded-full px-6 py-3.5 text-[11px] font-extrabold uppercase tracking-[.16em] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mb-champagne)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--mb-ink)] ${linkButtonVariants[variant]} ${className}`}
    >
      {children}
      <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}

/** Small gold text link. Opens other sites in a new tab. */
export function TextLink({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  const style = `group inline-flex min-h-11 items-center gap-2 text-xs font-extrabold uppercase tracking-[.12em] text-[var(--mb-champagne)] transition-colors hover:text-[var(--mb-ivory)] ${className}`;
  if (/^https?:/.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={style}>
        {children}
        <ArrowUpRight size={15} aria-hidden />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    );
  }
  return (
    <Link href={href} className={style}>
      {children}
      <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}
