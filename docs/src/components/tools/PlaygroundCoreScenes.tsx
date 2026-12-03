'use client';

import { Bell, Check, ChevronRight, GitBranch, GitCommitHorizontal, Mail, ShieldCheck, TriangleAlert } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';

import { Scene } from './PlaygroundScene';
import styles from './PlaygroundScene.module.css';
import core from './PlaygroundCoreScenes.module.css';

const preferenceGroups = [
  { label: 'Project activity', options: [
    { key: 'deploys', label: 'Deployment updates', description: 'Successful and failed releases', Icon: GitCommitHorizontal },
    { key: 'digest', label: 'Weekly digest', description: 'A summary every Monday', Icon: Bell },
  ] },
  { label: 'Account', options: [
    { key: 'security', label: 'Security alerts', description: 'Sign-ins and access changes', Icon: ShieldCheck },
  ] },
] as const;

export function NotificationPreferences() {
  const descriptionId = useId();
  const [enabled, setEnabled] = useState({ deploys: true, digest: false, security: true });

  return (
    <Scene title="Notification preferences">
      <div className={core.preferenceGroups}>
        {preferenceGroups.map(({ label, options }) => (
          <fieldset className={core.preferenceGroup} key={label}>
            <legend className={core.groupTitle}>{label}</legend>
            <ul className={core.preferences}>
              {options.map(({ key, label: option, description, Icon }) => (
                <li className={core.preference} key={key}>
                  <Icon size={16} className={core.preferenceIcon} aria-hidden="true" />
                  <div className={core.preferenceCopy}>
                    <span className={styles.label}>{option}</span>
                    <span className={styles.muted} id={`${descriptionId}-${key}`}>{description}</span>
                  </div>
                  <button type="button" className={styles.toggle} role="switch" aria-label={option}
                    aria-checked={enabled[key]} aria-describedby={`${descriptionId}-${key}`}
                    onClick={() => setEnabled(current => ({ ...current, [key]: !current[key] }))} />
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
      </div>
    </Scene>
  );
}

const deployments = [
  { id: 'v2.4.0', environment: 'Production', duration: '1m 18s', branch: 'main', checks: '8 of 8 passed', status: 'Passed', tone: 'success' },
  { id: 'v2.4.0-rc.2', environment: 'Preview', duration: '48s', branch: 'release', checks: '1 of 8 failed', status: 'Failed', tone: 'error' },
  { id: 'v2.4.0-rc.1', environment: 'Preview', duration: '1m 04s', branch: 'release', checks: '8 of 8 passed', status: 'Passed', tone: 'success' },
] as const;

const filters = ['All', 'Passed', 'Failed'] as const;

export function DeploymentHistory() {
  const [filter, setFilter] = useState<(typeof filters)[number]>('All');
  const [open, setOpen] = useState<string | null>(deployments[0].id);
  const detailId = useId();
  const visible = filter === 'All' ? deployments : deployments.filter(entry => entry.status === filter);
  const selected = visible.find(entry => entry.id === open);

  return (
    <Scene title="Deployment history">
      <div className={core.deploymentFrame}>
        <div className={core.deploymentToolbar}>
          <div className={core.filterBar} role="group" aria-label="Filter deployments">
            {filters.map(option => (
              <button key={option} type="button" aria-pressed={filter === option} onClick={() => setFilter(option)}>{option}</button>
            ))}
          </div>
          <span className={core.runCount} role="status">{visible.length} {visible.length === 1 ? 'run' : 'runs'}</span>
        </div>
        <div className={core.deploymentGrid}>
          <table className={core.deploymentTable} aria-label="Deployment runs">
            <thead><tr>
              <th scope="col">Release</th>
              <th scope="col" className={core.desktopMeta}>Environment</th>
              <th scope="col" className={core.desktopMeta}>Run time</th>
              <th scope="col">Status</th>
            </tr></thead>
            <tbody>
              {visible.map(({ id, environment, duration, status, tone }) => {
                const expanded = selected?.id === id;
                return (
                  <tr key={id} data-current={expanded || undefined}>
                    <td>
                      <button type="button" className={core.release} aria-expanded={expanded} aria-controls={detailId}
                        onClick={() => setOpen(expanded ? null : id)}>
                        <code>{id}</code><ChevronRight size={13} aria-hidden="true" />
                      </button>
                      <span className={core.mobileMeta}>{environment} · {duration}</span>
                    </td>
                    <td className={core.desktopMeta}>{environment}</td>
                    <td className={core.desktopMeta}>{duration}</td>
                    <td><span className={core.outcome} data-tone={tone}>{status}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <aside className={core.runDetail} id={detailId} aria-label="Run details" aria-live="polite">
            {selected ? <>
              <div className={core.runDetailTitle}><GitBranch size={14} aria-hidden="true" /><strong>{selected.id}</strong></div>
              <dl>
                <div><dt>Branch</dt><dd><code>{selected.branch}</code></dd></div>
                <div><dt>Checks</dt><dd>{selected.checks}</dd></div>
              </dl>
            </> : <p>Select a release to inspect its run.</p>}
          </aside>
        </div>
      </div>
    </Scene>
  );
}

const teamRoles = ['Admin', 'Editor', 'Viewer'] as const;
type TeamRole = (typeof teamRoles)[number];

const team = [
  { id: 'avi', name: 'Avi Rao', email: 'avi@example.com', initials: 'AR', role: 'Admin', tone: 'secondary' },
  { id: 'mia', name: 'Mia Chen', email: 'mia@example.com', initials: 'MC', role: 'Editor', tone: 'info' },
  { id: 'sam', name: 'Sam Reyes', email: 'sam@example.com', initials: 'SR', role: 'Viewer', tone: 'neutral' },
] as const;

type TeamMember = typeof team[number];

export function TeamPermissions() {
  const [roles, setRoles] = useState<Partial<Record<TeamMember['id'], TeamRole>>>({});
  const [message, setMessage] = useState('');

  function updateRole(member: TeamMember, role: TeamRole) {
    setRoles(current => ({ ...current, [member.id]: role }));
    setMessage(`${member.name}’s role updated to ${role.toLowerCase()}.`);
  }

  return (
    <Scene title="Team permissions">
      <div className={core.teamHeader} aria-hidden="true"><span>Member</span><span>Role</span></div>
      <ul className={core.team}>
        {team.map(member => (
          <li className={core.member} key={member.id}>
            <span className={core.memberAvatar} data-tone={member.tone} aria-hidden="true">{member.initials}</span>
            <div className={core.memberIdentity}>
              <span className={styles.label}>{member.name}</span>
              <span className={styles.muted}>{member.email}</span>
            </div>
            <select className={core.memberRole} aria-label={`Role for ${member.name}`} value={roles[member.id] ?? member.role}
              onChange={event => updateRole(member, event.target.value as TeamRole)}>
              {teamRoles.map(role => <option key={role}>{role}</option>)}
            </select>
          </li>
        ))}
      </ul>
      <p className={core.liveMessage} role="status">{message}</p>
    </Scene>
  );
}

export function IncidentAlert() {
  const [acknowledged, setAcknowledged] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const detailId = useId();

  return (
    <Scene title="Incident alert">
      <div className={core.incident}>
        <div className={core.incidentIcon}><TriangleAlert size={19} aria-hidden="true" /></div>
        <div className={core.incidentCopy}>
          <div className={core.incidentTitle}>
            <strong>Elevated API latency</strong><span className={core.outcome} data-tone="warning">Investigating</span>
          </div>
          <p>Requests are taking longer than usual. Retries are enabled.</p>
          <span className={core.incidentScope}>Production API · US East</span>
        </div>
        <div className={core.incidentActions}>
          <button className={acknowledged ? styles.outlineButton : styles.button} type="button"
            onClick={() => setAcknowledged(current => !current)}>{acknowledged ? 'Reopen alert' : 'Acknowledge'}</button>
          <button className={core.textAction} type="button" aria-expanded={detailsOpen} aria-controls={detailId}
            onClick={() => setDetailsOpen(current => !current)}>{detailsOpen ? 'Hide details' : 'View details'}</button>
        </div>
        <div className={core.incidentDetail} id={detailId} hidden={!detailsOpen}>
          <dl>
            <div><dt>Affected</dt><dd>API gateway</dd></div>
            <div><dt>Operational</dt><dd>Background jobs, EU West</dd></div>
          </dl>
        </div>
        <span className={core.incidentStatus} role="status">
          {acknowledged && <><Check size={13} aria-hidden="true" /> Acknowledged</>}
        </span>
      </div>
    </Scene>
  );
}

const billingOptions = [
  { label: 'Monthly', price: 24, billingTotal: '$24 billed monthly' },
  { label: 'Annual', price: 19, billingTotal: '$228 billed annually' },
] as const;

export function BillingCadence() {
  const [cadence, setCadence] = useState<(typeof billingOptions)[number]>(billingOptions[0]);
  const choiceId = useId();

  return (
    <Scene title="Billing cadence">
      <div className={core.billingChoices} role="group" aria-label="Choose billing cadence">
        {billingOptions.map(option => (
          <button type="button" className={core.plan} key={option.label} aria-label={option.label}
            aria-describedby={`${choiceId}-${option.label}`} aria-pressed={cadence === option} onClick={() => setCadence(option)}>
            <span className={core.planHeader}><span>{option.label}</span>{cadence === option && <Check size={14} aria-hidden="true" />}</span>
            <span id={`${choiceId}-${option.label}`} className={core.price}><strong>${option.price}</strong><span>/ month</span></span>
          </button>
        ))}
      </div>
      <div className={core.invoiceFoot} role="status">
        <span>{cadence.billingTotal}</span>
        <span className={core.savings}>Annual saves <strong>$60</strong> a year</span>
      </div>
    </Scene>
  );
}

export function InviteTeammates() {
  const fieldId = useId();
  const [email, setEmail] = useState('');
  const [added, setAdded] = useState('');

  function addInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim();
    if (!address) return;
    setAdded(address);
    setEmail('');
  }

  return (
    <Scene title="Invite teammates" compact>
      <form className={core.inviteForm} onSubmit={addInvite}>
        <label className={styles.label} htmlFor={fieldId}>Email address</label>
        <div className={core.inviteField}>
          <Mail size={15} aria-hidden="true" />
          <input id={fieldId} className={styles.field} type="email" value={email} required
            placeholder="name@example.com" onChange={event => setEmail(event.target.value)} />
          <button className={styles.button} type="submit">Add invite</button>
        </div>
        <span className={core.invitePermission}><ShieldCheck size={14} aria-hidden="true" /> Viewer access</span>
      </form>
      <div className={core.inviteResult} role="status">
        {added && <><Check size={14} aria-hidden="true" /><span>Invite added for <strong>{added}</strong>.</span></>}
      </div>
    </Scene>
  );
}
