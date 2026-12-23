import { useState, type FormEvent } from 'react';
import { CircleCheck } from 'lucide-react';
import { brand, eventTypes, faqGroups, type EventTypeValue } from '@/lib/content';
import { FaqList, sectionClass } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button, Field, HoneypotField, Label, SectionEyebrow, SelectField } from '@/components/site/ui';
import { normalizeEventType, submitLead, type LeadInput } from '@/lib/leads';

const guestOptions = ['1–50', '50–100', '100–150', '150–250', '250–500', '500+'] as const;
const emptyForm = { name: '', email: '', phone: '', eventType: '', eventDate: '', guests: '', message: '', website: '' };

function ContactForm() {
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const set = (key: keyof typeof emptyForm) => (value: string) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const picked = eventTypes.find((type) => type.label === form.eventType);
      await submitLead({
        source: 'contact',
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        eventType: normalizeEventType((picked?.value ?? 'Other') as EventTypeValue),
        eventDate: form.eventDate || null,
        guestCount: (form.guests || null) as LeadInput['guestCount'],
        notes: form.message.trim(),
        website: form.website,
      });
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `We could not send your message. Please call ${brand.phone}.`);
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className="flex min-h-[420px] flex-col items-center justify-center text-center animate-rise">
        <CircleCheck size={56} strokeWidth={1.4} className="text-[var(--mb-champagne)]" aria-hidden />
        <h2 className="mt-5 font-display text-4xl">We have your message.</h2>
        <p className="mt-3 max-w-sm text-base leading-7 text-[var(--mb-muted)]">
          We’ll reply to {form.email}. In a hurry? Call {brand.phone}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="relative space-y-5">
      <h2 className="font-display text-4xl">Send a note</h2>
      <HoneypotField value={form.website} onChange={set('website')} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" value={form.name} onChange={set('name')} required autoComplete="name" testId="input-contact-name" />
        <Field label="Phone (optional)" type="tel" value={form.phone} onChange={set('phone')} testId="input-contact-phone" />
      </div>
      <Field label="Email" type="email" value={form.email} onChange={set('email')} required testId="input-contact-email" />
      <div className="grid gap-5 sm:grid-cols-3">
        <SelectField label="Event" value={form.eventType} onChange={set('eventType')} options={eventTypes.map((type) => type.label)} empty="Choose one" testId="input-contact-event" />
        <Field label="Date" type="date" value={form.eventDate} onChange={set('eventDate')} testId="input-contact-date" />
        <SelectField label="Guests" value={form.guests} onChange={set('guests')} options={guestOptions} empty="Not sure" testId="input-contact-guests" />
      </div>
      <label className="block">
        <Label>Message</Label>
        <textarea
          data-testid="input-contact-message"
          required
          maxLength={2000}
          value={form.message}
          onChange={(e) => set('message')(e.target.value)}
          rows={5}
          className="mt-2 w-full rounded-xl border border-[var(--mb-glass-border)] bg-[var(--mb-glass)] px-4 py-3 text-sm leading-6 text-[var(--mb-ivory)] outline-none placeholder:text-[var(--mb-muted)] focus:border-[var(--mb-champagne)] focus:ring-1 focus:ring-[var(--mb-champagne)]"
          placeholder="Your venue, what you’d like, any questions"
        />
      </label>
      {error && (
        <p role="alert" className="border-l-2 border-[var(--mb-crimson)] bg-[var(--mb-crimson)]/15 px-4 py-3 text-base leading-6">
          {error}
        </p>
      )}
      <Button type="submit" variant="red" testId="button-contact-submit" disabled={submitting} showArrow={!submitting} className="w-full sm:w-auto">
        {submitting ? 'Sending…' : 'Send message'}
      </Button>
      <p className="text-sm leading-6 text-[var(--mb-muted)]">An inquiry does not hold your date. A signed contract and deposit do.</p>
    </form>
  );
}

export function ContactPage() {
  const { openBuilder, openDate } = useSiteFunnels();
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Let’s talk about"
        accent="your night."
        subtitle="Call, email, or send a note. If you already have a date, start with that."
        photo="ballroom-blue"
        photoAlt="Blue-lit reception room with a DJ booth and two screens"
      >
        <Button onClick={() => openBuilder()} variant="red" testId="button-contact-build">
          Build my event
        </Button>
        <Button onClick={openDate} variant="outline" testId="button-contact-date" showArrow={false}>
          Check my date
        </Button>
      </PageHero>
      <section className={`mb-band-soft ${sectionClass}`}>
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
          <address className="not-italic">
            <SectionEyebrow>Reach us directly</SectionEyebrow>
            <a href={`tel:${brand.phoneTel}`} className="mt-6 block font-display text-4xl hover:text-[var(--mb-champagne)] sm:text-5xl">
              {brand.phone}
            </a>
            <p className="mt-1 text-base text-[var(--mb-muted)]">Toll free, {brand.phoneWord}</p>
            <a href={`mailto:${brand.email}`} className="mt-7 block break-all text-xl font-bold underline decoration-[var(--mb-line-strong)] underline-offset-8 hover:text-[var(--mb-champagne)]">
              {brand.email}
            </a>
            <p className="mt-8 text-lg leading-8 text-[var(--mb-ivory-soft)]">
              {brand.address}
              <br />
              {brand.city}
            </p>
            <p className="mt-2 text-base text-[var(--mb-muted)]">By appointment</p>
          </address>
          <div className="mb-card !transform-none p-6 sm:p-9">
            <ContactForm />
          </div>
        </div>
      </section>
      <section id="questions" className={`scroll-mt-20 ${sectionClass}`}>
        <div className="mx-auto max-w-7xl">
          <SectionEyebrow>Common questions</SectionEyebrow>
          <h2 className="mt-5 font-display text-5xl leading-none sm:text-6xl">Straight answers.</h2>
          <div className="mt-12 space-y-14">
            {faqGroups.map((group) => (
              <div key={group.title} className="grid gap-5 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
                <h3 className="font-display text-3xl text-[var(--mb-champagne)]">{group.title}</h3>
                <FaqList items={group.items} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
