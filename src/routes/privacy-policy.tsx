import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy-policy")({
  component: PrivacyPolicy,
});

function PrivacyPolicy() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="mb-2 text-4xl font-bold">Privacy Policy</h1>
      <p className="mb-8 text-sm text-muted-foreground">Last updated: June 2026</p>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">Introduction</h2>
        <p className="leading-7 text-muted-foreground">
          Lyfelon Couples ("Lyfelon", "we", "our", or "us") is a relationship and couple-management
          application that helps partners stay connected through chat, reminders, wishes, tasks, and
          shared activities.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">
          This Privacy Policy explains what information we collect, how we use it, how we protect
          it, and the choices available to you.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">
          By using Lyfelon Couples, you agree to the collection and use of information in accordance
          with this Privacy Policy.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">Information We Collect</h2>

        <h3 className="mb-2 mt-5 text-lg font-medium">Account Information</h3>
        <p className="leading-7 text-muted-foreground">
          When you create an account, we may collect:
        </p>
        <ul className="mt-2 list-disc space-y-2 pl-6 text-muted-foreground">
          <li>Email address</li>
          <li>Authentication identifiers provided through Supabase Authentication</li>
          <li>Basic profile information you choose to provide</li>
        </ul>

        <h3 className="mb-2 mt-5 text-lg font-medium">User Content</h3>
        <p className="leading-7 text-muted-foreground">
          To provide app functionality, we may store information that you create within the app,
          including:
        </p>
        <ul className="mt-2 list-disc space-y-2 pl-6 text-muted-foreground">
          <li>Chat messages</li>
          <li>Tasks and task status</li>
          <li>Reminders</li>
          <li>Wishes</li>
          <li>Couple relationship data</li>
          <li>Preferences and settings</li>
        </ul>

        <h3 className="mb-2 mt-5 text-lg font-medium">Device Information</h3>
        <p className="leading-7 text-muted-foreground">
          We may collect limited device-related information necessary for app functionality, such
          as:
        </p>
        <ul className="mt-2 list-disc space-y-2 pl-6 text-muted-foreground">
          <li>Device identifiers used for notifications</li>
          <li>Operating system information</li>
          <li>App version information</li>
          <li>Diagnostic and error information</li>
        </ul>

        <h3 className="mb-2 mt-5 text-lg font-medium">Push Notification Data</h3>
        <p className="leading-7 text-muted-foreground">
          If you enable notifications, we may store notification tokens to deliver chat and activity
          notifications.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">How We Use Information</h2>
        <p className="leading-7 text-muted-foreground">We use collected information to:</p>
        <ul className="mt-2 list-disc space-y-2 pl-6 text-muted-foreground">
          <li>Create and manage user accounts</li>
          <li>Authenticate users securely</li>
          <li>Synchronize information between partners</li>
          <li>Deliver chat functionality</li>
          <li>Send notifications and reminders</li>
          <li>Improve app performance and reliability</li>
          <li>Detect abuse, fraud, or unauthorized access</li>
          <li>Provide customer support</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">Push Notifications</h2>
        <p className="leading-7 text-muted-foreground">
          Lyfelon Couples may send notifications related to:
        </p>
        <ul className="mt-2 list-disc space-y-2 pl-6 text-muted-foreground">
          <li>New messages</li>
          <li>Couple activity updates</li>
          <li>Reminders and important events</li>
        </ul>
        <p className="mt-3 leading-7 text-muted-foreground">
          You may disable notifications through your device settings at any time.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">Data Storage and Security</h2>
        <p className="leading-7 text-muted-foreground">
          User data is stored using secure cloud infrastructure and authentication services.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">
          We implement reasonable technical and organizational measures to protect information from
          unauthorized access, disclosure, alteration, or destruction.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">
          While we strive to protect your information, no method of electronic storage or
          transmission over the internet can be guaranteed to be 100% secure.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">Third-Party Services</h2>
        <p className="leading-7 text-muted-foreground">
          Lyfelon Couples uses third-party service providers to operate the application.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">These providers may include:</p>
        <ul className="mt-2 list-disc space-y-2 pl-6 text-muted-foreground">
          <li>Supabase (authentication and database services)</li>
          <li>Google Play Services</li>
          <li>Push notification providers used for message delivery</li>
          <li>Cloudflare (hosting and content delivery)</li>
          <li>Capacitor (mobile app framework)</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">Data Sharing and Disclosure</h2>
        <p className="leading-7 text-muted-foreground">
          We do not sell your personal information to third parties.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">
          We may share information with third-party service providers solely for the purpose of
          operating the application (as listed in the Third-Party Services section). These providers
          are contractually obligated to protect your data and use it only for the services we
          request.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">
          We may disclose information if required to do so by law, or in response to valid legal
          requests by public authorities (e.g., a court or government agency).
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">Data Retention</h2>
        <p className="leading-7 text-muted-foreground">
          We retain user information only for as long as necessary to provide app services, comply
          with legal obligations, resolve disputes, and enforce agreements.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">
          Data may be removed when accounts are deleted, subject to legal or operational
          requirements.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">International Data Transfers</h2>
        <p className="leading-7 text-muted-foreground">
          Your information may be transferred to and processed in countries other than your country
          of residence. These countries may have data protection laws that differ from those in your
          jurisdiction.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">
          When we transfer data internationally, we take appropriate safeguards to ensure your
          information remains protected in accordance with this Privacy Policy.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">Account Deletion</h2>
        <p className="leading-7 text-muted-foreground">
          Users may delete their account directly within the app under Settings &gt; Account &gt; Delete account.
          Account deletion requires email verification and will permanently remove the account and
          all associated shared data.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">
          To request account deletion, contact:
        </p>
        <p className="mt-2 font-medium">support@lyfelon.com</p>
        <p className="mt-3 leading-7 text-muted-foreground">
          We will process deletion requests within a reasonable period unless retention is required
          for legal, security, or operational reasons.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">Children's Privacy</h2>
        <p className="leading-7 text-muted-foreground">
          Lyfelon Couples is not intended for children under the age of 13.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">
          We do not knowingly collect personal information from children under 13. If we become
          aware that such information has been collected, we will take appropriate steps to remove
          it.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-2xl font-semibold">Changes to This Privacy Policy</h2>
        <p className="leading-7 text-muted-foreground">
          We may update this Privacy Policy from time to time.
        </p>
        <p className="mt-3 leading-7 text-muted-foreground">
          Any updates will be posted on this page along with the revised effective date.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-2xl font-semibold">Contact Us</h2>
        <p className="leading-7 text-muted-foreground">
          If you have questions about this Privacy Policy, please contact:
        </p>
        <div className="mt-4 space-y-1">
          <p>Email: support@lyfelon.com</p>
          <p>Website: https://lyfelon.com</p>
        </div>
      </section>
    </main>
  );
}
