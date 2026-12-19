export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-[760px] px-5 py-14 lg:py-20">
      <h1 className="font-display text-4xl font-bold text-ink">Terms of Service</h1>
      <p className="mt-3 text-sm text-muted-text">Last updated: December 2026</p>
      <div className="mt-8 flex flex-col gap-5 leading-[1.7] text-ink/85">
        <p>Holiday Hangout helps people discover and host small, in-person gatherings in public places. By creating an account or using the service, you agree to these terms.</p>
        <h2 className="font-display text-2xl font-bold text-ink">Accounts</h2>
        <p>Provide accurate information when you sign up, keep your credentials to yourself, and be at least 18 years old to use Holiday Hangout.</p>
        <h2 className="font-display text-2xl font-bold text-ink">Gatherings</h2>
        <p>Hosts choose public venues and approve who attends. Holiday Hangout is a discovery and introduction service — we do not attend, organise, or guarantee gatherings, and we are not responsible for arrangements made between hosts and guests. Always meet in public places and pay for your own food and drinks unless agreed otherwise with your host.</p>
        <h2 className="font-display text-2xl font-bold text-ink">Acceptable use</h2>
        <p>Don&apos;t misuse the service, harass other members, post misleading information, or use Holiday Hangout for commercial solicitation. We may suspend accounts that break these terms or our Community Guidelines.</p>
        <h2 className="font-display text-2xl font-bold text-ink">Local demo notice</h2>
        <p>This page is part of a local development build. Treat any gatherings you find here as demonstration content.</p>
      </div>
    </div>
  );
}
