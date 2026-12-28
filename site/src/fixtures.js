// Fictional articles and prewritten analyst outputs for one reproducible batch.
export const sampleDate = '2026-11-04'

const examples = [
  ['Fortinet issues a gateway security advisory', 'High', 'Vulnerability', 'Fortinet FortiGate', 'Cybersecurity Defense', 'A sample vendor bulletin describes a critical issue affecting certain gateway versions.', 'Check inventory for affected versions and verify the vendor guidance.', 'gateway-advisory'],
  ['Northstar discloses exposure in its file portal', 'High', 'Data Breach', 'Northstar Transfer', 'Third-Party and Cloud Computing Cybersecurity', 'A fictional file-transfer provider reports that customer documents may have been exposed.', 'Check whether the service is in use and verify the scope with the provider.', 'file-portal'],
  ['Chrome update addresses browser stability and security', 'Medium', 'Vulnerability', 'Google Chrome', 'Cybersecurity Defense', 'A synthetic release bulletin describes security improvements in a regular browser update.', 'Confirm the update is included in the standard browser rollout.', 'browser-update'],
  ['Regional authority opens consultation on incident notices', 'Low', 'Policy/Regulation', 'None', 'Cybersecurity Governance', 'A fictional regulator requests comments on updated incident reporting timelines.', 'Share the draft with the compliance team for tracking.', 'reporting-consultation'],
  ['Industrial sensor supplier posts a recovery bulletin', 'Medium', 'Other', 'Meridian Sensor Hub', 'Industrial Control Systems Cybersecurity', 'A fictional equipment supplier publishes guidance on restoring a sensor hub after a disruption.', 'Ask operations to review the applicable recovery procedures.', 'sensor-bulletin'],
]

export const stories = examples.map(([headline, risk, category, affected_technology, ecc_domain, summary, recommended_action, slug]) => ({
  headline, risk, category,
  affected_technology: affected_technology === 'None' ? 'N/A' : affected_technology,
  ecc_domain: ({
    'Cybersecurity Governance': '1',
    'Cybersecurity Defense': '2',
    'Third-Party and Cloud Computing Cybersecurity': '4',
    'Industrial Control Systems Cybersecurity': '5',
  })[ecc_domain] + ' ' + ecc_domain,
  summary, recommended_action, source: 'https://example.com/' + slug,
}))
