export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-[760px] px-5 py-14 lg:py-20">
      <h1 className="font-display text-4xl font-bold text-ink">Privacy Policy</h1>
      <p className="mt-3 text-sm text-muted-text">Last updated: December 2026</p>
      <div className="mt-8 flex flex-col gap-5 leading-[1.7] text-ink/85">
        <p>Holiday Hangout is designed to share as little as possible. Your email address is used only for sign-in and is never shown on public gathering pages.</p>
        <h2 className="font-display text-2xl font-bold text-ink">What we store</h2>
        <p>Your profile (display name, city, interests), the gatherings you create, and your participation requests. Public gathering listings intentionally exclude host identities and contact details.</p>
        <h2 className="font-display text-2xl font-bold text-ink">Who can see what</h2>
        <p>Gathering lists are public. Your request status is visible to you and to the gathering&apos;s host. Profile details are only visible to you when signed in.</p>
        <h2 className="font-display text-2xl font-bold text-ink">Your control</h2>
        <p>You can update your profile at any time from the Profile page. To delete your account and personal data, contact the service operator.</p>
        <h2 className="font-display text-2xl font-bold text-ink">Local demo notice</h2>
        <p>This page is part of a local development build running against a local emulator; data never leaves your machine in this setup.</p>
      </div>
    </div>
  );
}
