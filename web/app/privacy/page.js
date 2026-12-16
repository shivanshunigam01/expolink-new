import Link from 'next/link';
import { Logo } from '@/components/ui';

export const metadata = {
  title: 'Privacy Policy',
  description: 'How ExpoLink collects, uses, stores and shares personal information for the marketplace, ticket booking and mobile apps.',
  alternates: { canonical: '/privacy' },
  robots: { index: true, follow: true },
};

const updated = '16 December 2026';

function Section({ id, title, children }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line pt-8">
      <h2 className="text-xl sm:text-2xl">{title}</h2>
      <div className="mt-4 space-y-3 leading-relaxed text-slate [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-white">
      <header className="border-b border-line pt-safe">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-4">
          <Link href="/" aria-label="ExpoLink home"><Logo /></Link>
          <nav className="flex gap-4 text-sm font-semibold">
            <Link className="link" href="/app">App</Link>
            <Link className="link" href="/login">Sign in</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10 pb-safe sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate">Legal</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Privacy Policy</h1>
        <p className="mt-3 text-slate">Last updated: {updated}</p>
        <p className="mt-6 leading-relaxed text-slate">
          This policy describes how ExpoLink handles personal information when you use our website,
          customer marketplace, vendor and admin dashboards, and the ExpoLink Android and iOS apps
          (including when those apps open ExpoLink inside a web view). It is written from the
          product&apos;s current implementation and is subject to business and legal review before
          you publish it as a binding policy.
        </p>

        <nav aria-label="On this page" className="mt-8 rounded-xl bg-hall p-5">
          <p className="font-semibold text-ink">On this page</p>
          <ol className="mt-3 columns-1 gap-8 space-y-1.5 text-sm sm:columns-2">
            {[
              ['introduction', '1. Introduction and scope'],
              ['collect', '2. Information we collect'],
              ['account', '3. Account and contact information'],
              ['orders', '4. Orders and marketplace transactions'],
              ['tickets', '5. Expo registrations and ticket bookings'],
              ['vendor', '6. Vendor and business information'],
              ['payments', '7. Payment processing'],
              ['uploads', '8. Uploaded images'],
              ['camera', '9. Camera access'],
              ['cookies', '10. Cookies and sessions'],
              ['use', '11. How information is used'],
              ['sharing', '12. Sharing and service providers'],
              ['security', '13. Data security'],
              ['retention', '14. Data retention'],
              ['deletion', '15. Account deletion'],
              ['rights', '16. Your privacy rights'],
              ['children', '17. Children\'s privacy'],
              ['changes', '18. Changes to this policy'],
              ['contact', '19. Contact'],
            ].map(([id, label]) => (
              <li key={id} className="break-inside-avoid"><a className="link" href={`#${id}`}>{label}</a></li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          <Section id="introduction" title="1. Introduction and scope">
            <p>
              ExpoLink is a marketplace and ticket-booking service for exhibition stalls and expos.
              This policy covers personal data processed through:
            </p>
            <ul>
              <li>The public marketing site and contact form</li>
              <li>Customer accounts under <strong>/app</strong></li>
              <li>Vendor accounts under <strong>/vendor</strong></li>
              <li>Admin tooling under <strong>/admin</strong> (operated by ExpoLink staff)</li>
              <li>Native apps that load the hosted customer app</li>
            </ul>
            <p>
              {/* TODO: Replace with the legal entity name once confirmed. */}
              The controller of personal data will be confirmed as: <strong>[LEGAL ENTITY NAME — TO BE CONFIRMED]</strong>.
            </p>
          </Section>

          <Section id="collect" title="2. Information we collect">
            <p>Depending on how you use ExpoLink, we may process:</p>
            <ul>
              <li>Account details you submit when you register or update your profile</li>
              <li>Order, delivery, booking and payment-status records created when you buy or sell</li>
              <li>Messages you send through the public contact form</li>
              <li>Images you upload for products, logos or expo listings</li>
              <li>Technical session data needed to keep you signed in</li>
              <li>Limited payment-provider identifiers returned by Razorpay after checkout</li>
            </ul>
            <p>We do not operate a separate analytics product in the current application code.</p>
          </Section>

          <Section id="account" title="3. Account and contact information">
            <p>When you create an account we store:</p>
            <ul>
              <li><strong>Name</strong></li>
              <li><strong>Email address</strong> (unique sign-in identifier)</li>
              <li><strong>Phone number</strong></li>
              <li><strong>Optional company / business name</strong></li>
              <li><strong>Account role</strong> (exhibitor, vendor, visitor or admin)</li>
              <li><strong>Password</strong>, stored only as a one-way bcrypt hash — ExpoLink cannot read your password in plain text</li>
            </ul>
            <p>
              The public contact form may also collect name, email, phone and message text so the
              ExpoLink team can respond.
            </p>
          </Section>

          <Section id="orders" title="4. Orders and marketplace transactions">
            <p>When you place a marketplace order we store order contents and delivery details such as:</p>
            <ul>
              <li>Products, quantities, prices and order status history</li>
              <li>Expo, hall and stall delivery instructions where provided</li>
              <li>Delivery contact name, phone number and optional notes</li>
              <li>Payment method (pay on delivery or online) and payment status</li>
            </ul>
            <p>
              Vendors see the order information they need to fulfil deliveries. Admins can review
              orders for support, commission and refund handling.
            </p>
          </Section>

          <Section id="tickets" title="5. Expo registrations and ticket bookings">
            <p>Ticket bookings store:</p>
            <ul>
              <li>The expo and ticket type</li>
              <li>Attendee name for each pass</li>
              <li>Ticket status (including check-in) and payment status</li>
              <li>A unique gate-pass code shown as a QR code on your device</li>
            </ul>
            <p>
              Gate staff may scan that QR code with a device camera, or enter the code manually,
              to mark a pass as used.
            </p>
          </Section>

          <Section id="vendor" title="6. Vendor and business information">
            <p>Vendor profiles may include business name, city, description, logo image and approval status.</p>
            <p>
              Approved vendors can list products with names, descriptions, categories, prices, stock,
              units and images. Product listings are shown to customers in the marketplace.
            </p>
          </Section>

          <Section id="payments" title="7. Payment processing through Razorpay">
            <p>
              Online payments are processed by <strong>Razorpay</strong>. ExpoLink creates a payment
              record with amount, status and Razorpay order or payment identifiers, and verifies
              checkout signatures and webhooks.
            </p>
            <p>
              Card, UPI and other instrument details are entered in Razorpay Checkout. ExpoLink&apos;s
              own forms do not collect card numbers. ExpoLink stores Razorpay identifiers and payment
              status needed to confirm orders and tickets; it does not implement card vaulting in
              application code. Razorpay&apos;s own privacy terms also apply to data they process.
            </p>
            <p>
              Refunds are handled operationally (for example through Admin &gt; Money) and may require
              action in the Razorpay dashboard as well as status updates in ExpoLink.
            </p>
          </Section>

          <Section id="uploads" title="8. Uploaded images and Cloudinary storage">
            <p>
              Product, logo and expo images are uploaded through ExpoLink and stored with
              <strong> Cloudinary</strong> when Cloudinary credentials are configured. Uploads are
              limited to image files (JPG, PNG or WebP) under 5 MB and may be resized on upload.
            </p>
            <p>
              Image URLs are saved against the related product, vendor or expo record. Removing an
              account does not automatically delete every historical image file from Cloudinary.
            </p>
          </Section>

          <Section id="camera" title="9. Camera access for QR scanning and uploads">
            <p>
              The admin gate check-in screen may request camera permission to scan ticket QR codes.
              On phones, the operating system file picker may also use the camera when you choose
              a photo to upload.
            </p>
            <p>
              Camera frames used for QR scanning are processed on the device to read the code;
              ExpoLink does not implement a separate cloud video-recording feature for gate scanning
              in the current code.
            </p>
          </Section>

          <Section id="cookies" title="10. Cookies and authentication sessions">
            <p>
              After you sign in, ExpoLink sets an HTTP-only session cookie named <strong>el_session</strong>.
              It holds a signed token, is scoped to the site path, uses <strong>SameSite=Lax</strong>,
              and is marked <strong>Secure</strong> in production. Sessions last up to 30 days unless
              you sign out, change your password, or your account is blocked or deleted.
            </p>
            <p>
              API requests from the browser stay on the same site origin (via Next.js rewrites), so
              the session cookie remains first-party. Mutating API calls also require an application
              request header as a CSRF safeguard.
            </p>
          </Section>

          <Section id="use" title="11. How information is used">
            <ul>
              <li>Create and manage accounts, roles and vendor approval</li>
              <li>Process marketplace orders, deliveries and ticket bookings</li>
              <li>Confirm online payments and track refunds that are due</li>
              <li>Show vendors and admins the information needed to fulfil or support a request</li>
              <li>Respond to contact-form messages</li>
              <li>Protect the service (authentication, rate limiting, abuse prevention)</li>
              <li>Meet app-store requirements such as in-app account deletion</li>
            </ul>
          </Section>

          <Section id="sharing" title="12. Information sharing and third-party service providers">
            <p>We share personal data only as needed to run the service, including with:</p>
            <ul>
              <li><strong>Hosting providers</strong> that run the website and API</li>
              <li><strong>MongoDB</strong> database hosting for application data</li>
              <li><strong>Cloudinary</strong> for image storage and delivery</li>
              <li><strong>Razorpay</strong> for online payment processing</li>
              <li><strong>Vendors and ExpoLink admins</strong>, who see order, booking or support data relevant to their role</li>
            </ul>
            <p>
              We do not sell personal information. We may disclose information if required by law or
              to protect users, vendors or the integrity of the platform.
            </p>
          </Section>

          <Section id="security" title="13. Data security">
            <p>
              ExpoLink uses HTTPS in production, hashed passwords, HTTP-only session cookies,
              CSRF request checks, security response headers, upload type and size limits, and
              server-side access controls by account role. No method of transmission or storage is
              perfectly secure; please use a strong unique password and sign out on shared devices.
            </p>
          </Section>

          <Section id="retention" title="14. Data retention">
            <p>
              {/* TODO: Confirm retention schedule with counsel / operations. */}
              Exact retention periods are not hard-coded as automatic purge jobs in the current
              application. In practice:
            </p>
            <ul>
              <li>Active account, order, ticket and payment records remain while the service needs them for fulfilment, support, accounting or dispute handling</li>
              <li>Contact messages remain until handled by staff</li>
              <li>Deleted accounts are anonymised as described below; related commercial records may be retained</li>
            </ul>
            <p>
              <strong>[RETENTION SCHEDULE — TO BE CONFIRMED]</strong> before publishing a final policy.
            </p>
          </Section>

          <Section id="deletion" title="15. Account deletion and data deletion requests">
            <p>
              Customers and vendors can delete their account from <strong>Account</strong> in the app
              after confirming their password. Admin accounts cannot be deleted through that flow.
            </p>
            <p>What the product does today when deletion succeeds:</p>
            <ul>
              <li>Your name is replaced with a generic label, your email is replaced with a non-working placeholder, and phone/company fields are cleared</li>
              <li>Your account status is set to deleted and your sessions are invalidated</li>
              <li>If you are a vendor, your vendor profile is suspended and your products are taken off the marketplace</li>
              <li>Open orders must be finished or cancelled first; deletion is refused while those orders remain open</li>
              <li>Order and related commercial records are kept for business continuity, with the person&apos;s identifying fields erased as above</li>
            </ul>
            <p>
              This is account deactivation with anonymisation of profile fields, not a guarantee that
              every historical database row, backup, log, Cloudinary asset or payment-provider record
              is erased immediately. For additional deletion requests, use the contact details below.
            </p>
          </Section>

          <Section id="rights" title="16. User privacy rights">
            <p>
              Depending on applicable law, you may have rights to access, correct or delete personal
              data, or to object to certain processing. You can review and update many account fields
              while signed in, and you can request deletion as described above.
            </p>
            <p>
              {/* TODO: Add jurisdiction-specific rights text after legal review. */}
              <strong>[APPLICABLE PRIVACY LAW / RIGHTS SUMMARY — TO BE CONFIRMED]</strong>
            </p>
          </Section>

          <Section id="children" title="17. Children&apos;s privacy">
            <p>
              ExpoLink is aimed at exhibitors, vendors and adult visitors arranging expo attendance.
              It is not directed at children. If you believe we have collected personal information
              from a child, contact us using the details below so we can review and remove it where
              appropriate.
            </p>
            <p>
              {/* TODO: Confirm minimum age for your markets / app stores. */}
              <strong>[MINIMUM AGE — TO BE CONFIRMED]</strong>
            </p>
          </Section>

          <Section id="changes" title="18. Changes to the privacy policy">
            <p>
              We may update this page when the product, hosting providers or legal requirements
              change. The &quot;Last updated&quot; date at the top will change when a revised version is
              published. Continued use of ExpoLink after an update means you should review the new
              text.
            </p>
          </Section>

          <Section id="contact" title="19. Contact and grievance information">
            <p>For privacy questions, account concerns or data requests:</p>
            <ul>
              {/* TODO: Replace placeholders with real support / grievance contacts before store submission. */}
              <li>Email: <strong>[PRIVACY / SUPPORT EMAIL — TO BE CONFIRMED]</strong></li>
              <li>Postal address: <strong>[REGISTERED / BUSINESS ADDRESS — TO BE CONFIRMED]</strong></li>
              <li>Grievance officer (if required): <strong>[NAME AND CONTACT — TO BE CONFIRMED]</strong></li>
            </ul>
            <p>
              You can also reach the team through the contact form on the ExpoLink marketing site.
            </p>
          </Section>
        </div>

        <aside className="mt-12 rounded-xl border border-line bg-hall p-5 text-sm leading-relaxed text-slate">
          <p className="font-semibold text-ink">Before publishing</p>
          <p className="mt-2">
            Replace every <strong>[TO BE CONFIRMED]</strong> placeholder, have counsel review this
            text, and confirm that the live product still matches these practices. This page is
            public at <code className="rounded bg-white px-1.5 py-0.5 text-ink">/privacy</code> and
            does not require sign-in.
          </p>
        </aside>
      </main>

      <footer className="border-t border-line pb-safe">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm">
          <Logo />
          <nav className="flex flex-wrap gap-4 font-semibold">
            <Link href="/">Home</Link>
            <Link href="/app">Marketplace</Link>
            <Link href="/login">Sign in</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
