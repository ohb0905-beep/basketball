import { CONTACT_EMAIL } from '../../config/appMeta';
import { PATCH_NOTES } from '../../data/patchNotes';
import { MarkPatchNotesSeen } from './MarkPatchNotesSeen';
import type { LegalDocumentLayoutProps } from './LegalDocumentLayout';

export const titles = {
  '/terms': 'Terms of use',
  '/privacy': 'Privacy policy',
  '/patch-notes': 'Patch notes',
};

const updates: Record<string, string> = {
  '1.6.0': 'Play elimination games in early playoff rounds. Stars who carry their teams now have more impact in the playoffs.',
  '1.5.0': 'Remove individual players from the Hall of Fame without clearing the entire archive.',
  '1.4.1': 'Fixed unresponsive header buttons when playing from the iPhone home screen.',
  '1.4.0': 'Finals now use each league’s series format. Playoff results better reflect team strength and seeding.',
  '1.3.2': 'Anonymous statistics now include how players discovered the game. Gameplay is unchanged.',
  '1.3.1': 'Moved to roadtomvp.com. Visit the old address to transfer your existing career.',
  '1.3.0': 'Save and share a career card at retirement or from the Hall of Fame.',
  '1.2.0': 'Choose a nationality, start at a US prep school and see the league on each offseason offer.',
  '1.1.4': 'Install the game on your phone’s home screen. Your save and gameplay stay the same.',
  '1.1.3': 'Removed unused fields from anonymous season statistics.',
  '1.1.2': 'A one-time difficulty survey at retirement helps guide future balance updates.',
  '1.1.1': 'Added tracking for the new career opportunities introduced in 1.1.0. Gameplay is unchanged.',
  '1.1.0': 'A tougher path to the NBA and rookie season, plus new opportunities in school and midway through your NBA career.',
  '1.0.1': 'Introduced patch notes and prepared for the next release.',
  '1.0.0': 'Launch of Road to MVP. Build a career from the high school bench to NBA MVP and jersey retirement.',
};

const contact = <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

export function EnglishDocument({ currentPath }: Pick<LegalDocumentLayoutProps, 'currentPath'>) {
  if (currentPath === '/patch-notes') return <>
    <MarkPatchNotesSeen />
    {PATCH_NOTES.map(note => (
      <section key={note.version} id={`v${note.version}`}>
        <h2 className="font-bold">v{note.version} · {note.date}</h2>
        <p>{updates[note.version] ?? note.summary}</p>
      </section>
    ))}
  </>;

  if (currentPath === '/terms') return <>
    <p>These terms govern your use of Road to MVP, a free browser-based basketball career simulation.</p>
    <section><h2 className="font-bold">1. Service</h2>
      Play without registering. Simulation rules and probabilities determine results, development, drafts, awards and stories. Google AdSense ads may appear.</section>
    <section><h2 className="font-bold">2. Local saves and resets</h2>
      Progress and Hall of Fame records are stored locally in your browser. Clearing cache or site data, private browsing or switching devices or browsers can reset saves or make them unrecoverable. Back up important records to JSON in Save &amp; guide.</section>
    <section><h2 className="font-bold">3. Changes and interruptions</h2>
      We may change, suspend or discontinue some or all of the service without prior notice for balance adjustments, improvements, fixes, server issues or operational reasons.</section>
    <section><h2 className="font-bold">4. Prohibited use</h2>
      Do not automate spam or repeated feedback requests, attempt unauthorized access or attacks on servers, databases or administrative areas, or send illegal or infringing content. Violations may lead to request limits or other protective measures.</section>
    <section><h2 className="font-bold">5. Intellectual property</h2>
      This unofficial game has no affiliation or sponsorship with the leagues, teams or competitions mentioned. Their trademarks and intellectual property belong to the respective owners.</section>
    <section><h2 className="font-bold">6. Liability and contact</h2>
      To the extent permitted by law, we accept no liability for damages from lost local saves, browser incompatibility or temporary network outages on this free service. Send questions and reports via Contact / Feedback or {contact}.</section>
  </>;

  return <>
    <p>Road to MVP processes only the data needed to provide the game as described below.</p>
    <section><h2 className="font-bold">1. Personal information</h2>
      No account or sign-in is required. We do not require your name, email address, phone number or payment details.</section>
    <section><h2 className="font-bold">2. Local storage</h2>
      Career progress, player stats, Hall of Fame entries, records, preferences and cached logos stay in browser local storage. They are not automatically sent to an account server. Clearing site data or resetting records in the game immediately deletes the affected data.</section>
    <section><h2 className="font-bold">3. Feedback</h2>
      When you send feedback, our API stores your category, title and message anonymously in Supabase. Debugging details include version, time, screen and tab, league, season, stage, player position, age, OVR and team, device type, resolution, browser, operating system and language. Preview the summary before sending. We do not automatically collect passwords, tokens, complete saves or personally identifying information. Temporary in-memory rate limits may prevent spam without permanent logs.</section>
    <section><h2 className="font-bold">4. Anonymous gameplay statistics</h2>
      <p>For balance, progression analysis and fixes, our API may record anonymous statistics in Supabase when a session starts, you open player creation, create or reset a career, finish a season, receive draft results, change leagues or retire.</p>
      <p>These include random browser, session and career IDs, version, device type, referral tag or domain, position, height, growth type, training, season, league, team results, playoffs, role, games missed, contract stage, draft pick, OVR, stats and honors including titles, MVP and Finals MVP.</p>
      <p>We exclude player names you enter, real names, email addresses, phone numbers, raw IP addresses, authentication tokens and complete saves. IDs use local and session storage. Offline play or failed submissions do not affect gameplay or saves.</p></section>
    <section><h2 className="font-bold">5. Retention and processing</h2>
      Anonymous feedback and statistics support fixes, balancing and service quality. We delete them when their purpose is met or under our retention policy. Supabase provides cloud storage. We do not otherwise disclose data to third parties unless legally required.</section>
    <section><h2 className="font-bold">6. Advertising and cookies</h2>
      Google AdSense may show ads. Google and other vendors use cookies to personalize ads based on visits here and elsewhere. Opt out in <a className="underline" href="https://adssettings.google.com">Google Ads Settings</a> or <a className="underline" href="https://www.aboutads.info/choices">AdChoices</a>. See <a className="underline" href="https://policies.google.com/technologies/partner-sites">Google’s partner data policy</a>. You can block cookies and still play.</section>
    <section><h2 className="font-bold">7. Updates and contact</h2>
      We announce policy changes here. Send questions via Contact / Feedback or {contact}.</section>
  </>;
}
