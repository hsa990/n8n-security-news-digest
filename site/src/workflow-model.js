// Port of Score & Flag Risks and the risk ordering in Build Email Report.
// Source: workflow/grc-cyber-risk-brief-v2.json at d80b2a35be5e34f421ff6270baff8fd5cf76615a.
export const watchlist = ['Microsoft', 'Windows', 'Exchange', 'Office', 'Fortinet', 'Cisco', 'VMware', 'Oracle', 'SAP', 'Citrix', 'Ruby on Rails', 'Rails', 'Linux', 'Chrome', 'Apache', 'Ivanti', 'Palo Alto']

export const stages = [
  '08:00 schedule', 'RSS intake', 'Latest five', 'Aggregate', 'AI Risk Analyst',
  'Score & Flag', 'Register + email',
]

export function scoreStory(story, date, list = watchlist) {
  const text = [story.headline, story.affected_technology, story.summary].join(' ').toLowerCase()
  const hits = list.filter(term => text.includes(term.toLowerCase()))
  let status = 'Monitor'
  if (story.risk === 'High') status = hits.length ? 'Escalate' : 'Review'

  return {
    hits,
    row: {
      Date: date,
      Headline: story.headline,
      Risk: story.risk,
      Category: story.category,
      'Affected Technology': story.affected_technology,
      'ECC Domain': story.ecc_domain,
      'Watchlist Match': hits.length ? 'Yes (' + hits.join(', ') + ')' : 'No',
      'Recommended Action': story.recommended_action,
      Status: status,
      Source: story.source,
    },
  }
}

export function summarizeBrief(rows) {
  const order = { High: 0, Medium: 1, Low: 2 }
  const count = risk => rows.filter(row => row.Risk === risk).length
  const escalate = rows.filter(row => row.Status === 'Escalate').length
  return {
    subject: 'Cyber Risk Brief ' + rows[0].Date + ' | ' + count('High') + ' High, ' + escalate + ' Escalate',
    summary: [rows[0].Date, rows.length + ' items', 'High: ' + count('High'), 'Medium: ' + count('Medium'), 'Low: ' + count('Low'), 'Escalate: ' + escalate].join(' · '),
    rows: [...rows].sort((a, b) => order[a.Risk] - order[b.Risk]),
  }
}
