import { brand } from '@/lib/content';
import { PageHero } from '@/components/site/Layout';

type Block = string | string[];

/** The policy from mbeventsny.com, word for word. */
const sections: { title: string; blocks: Block[] }[] = [
  {
    title: '1. Information we collect',
    blocks: [
      'We may collect the following types of personal information:',
      [
        'Contact Information: Name, email address, and phone number.',
        'Demographic Details: ZIP code, preferences, and interests.',
        'Additional Information: Details from customer surveys or offers.',
      ],
    ],
  },
  {
    title: '2. What we do with the information we gather',
    blocks: [
      'We require this information to understand your needs and provide you with a better service, and in particular for the following reasons:',
      [
        'Internal record keeping.',
        'We may use the information to improve our products and services.',
        'We may periodically send promotional emails about new products, special offers, or other information which we think you may find interesting using the email address which you have provided.',
        'From time to time, we may also use your information to contact you for market research purposes. We may contact you by email, SMS, or phone. We may use the information to customize the website according to your interests.',
      ],
    ],
  },
  {
    title: '3. Legal Basis and Purpose of Data Collection',
    blocks: [
      'We collect this information to improve our services and enhance user experience based on legitimate interest, consent, or as required by law. Specifically, we use your information for:',
      [
        'Service Improvement: Enhancing products and services based on your feedback.',
        'Communication: Sending you promotional information, with your consent.',
        'Market Research: Contacting you for surveys or studies via email, SMS, or phone.',
      ],
    ],
  },
  {
    title: '4. Data Retention',
    blocks: ['We retain your data only as long as necessary for the purposes mentioned, or as required by law. Personal data is regularly reviewed and securely deleted when no longer needed.'],
  },
  {
    title: '5. Security',
    blocks: ['We use robust technical, organizational, and administrative measures to protect your data against unauthorized access, disclosure, or alteration.'],
  },
  {
    title: '6. Cookies',
    blocks: [
      'Cookies help us improve our website by analyzing site traffic. By accepting cookies, you agree to their use for tracking purposes. Users may disable cookies in their browser, though this may limit functionality. We may offer a cookie banner to manage preferences.',
    ],
  },
  {
    title: '7. Links to Other Websites',
    blocks: ['Our website may contain links to external websites, for which we are not responsible. We encourage you to review the privacy policies of those sites.'],
  },
  {
    title: '8. Sharing Your Information',
    blocks: ['We do not sell your information. We may share data with trusted third-party providers who adhere to strict data protection policies, ensuring data remains secure.'],
  },
  {
    title: '9. Your Rights',
    blocks: [
      'You have rights regarding your personal information, including the right to:',
      [
        'Access and request a copy of your data.',
        'Correct any inaccurate information.',
        'Request deletion of your data under certain conditions.',
        'Restrict processing or object to certain data uses.',
        `Withdraw consent for promotional communications by contacting us at ${brand.email}.`,
      ],
      `To exercise any of these rights, please contact us at ${brand.email}.`,
      'Please allow up to 30 days for a response.',
    ],
  },
];

export function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow="Last updated January 29th, 2025" title="Privacy policy" />
      <section className="px-5 pb-24 pt-6 text-[var(--mb-ivory)] sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl space-y-5 text-lg leading-8 text-[var(--mb-ivory-soft)]">
            <p>
              This privacy policy sets out how Michael Bryan Events uses and protects information that you provide when using our website. Michael Bryan Events is committed to protecting your privacy in line with legal requirements, including the GDPR and other applicable data protection regulations. We may update this policy periodically, so please check back to stay informed.
            </p>
            <p>
              Michael Bryan Events may change this policy from time to time by updating this page. You should check this page from time to time to ensure that you are happy with any changes.
            </p>
            {sections.map((section) => (
              <div key={section.title} className="space-y-4 pt-6">
                <h2 className="font-display text-3xl text-[var(--mb-ivory)]">{section.title}</h2>
                {section.blocks.map((block) =>
                  typeof block === 'string' ? (
                    <p key={block}>{block}</p>
                  ) : (
                    <ul key={block[0]} className="list-disc space-y-2 pl-6 marker:text-[var(--mb-champagne)]">
                      {block.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ),
                )}
              </div>
            ))}
            <address className="border-t border-[var(--mb-line-strong)] pt-6 not-italic">
              {brand.address}, {brand.city}
              <br />
              {brand.phoneWord}
              <br />
              {brand.email}
            </address>
          </div>
        </div>
      </section>
    </>
  );
}
