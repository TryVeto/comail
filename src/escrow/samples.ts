export interface SampleMail {
  id: string;
  sender: string;
  date: string;
  subject: string;
  body: string;
  needsReview?: true;
}

export const files = [
  { id: "26-4821", address: "4821 Oakridge Dr", city: "Costa Mesa, CA" },
  { id: "26-4838", address: "1142 Balboa Blvd", city: "Newport Beach, CA" },
] as const;

// From Spec 4's normalized, fictional .eml fixtures (veto-v0 8570f3e).
// Source excerpts omit bank identifiers; changes are retained as review states.
export const sampleMail: SampleMail[] = [
  {
    id: "oak-01", sender: "Morgan Lane", date: "2027-01-04T16:00:00Z",
    subject: "Opening packet · 26-4821",
    body: "Hi Hayden,\n\nThe buyers are Daniel Okafor and Priya Okafor. Please send the signed amendment when it comes back.\n\nMorgan",
  },
  {
    id: "oak-02", sender: "Hayden Brooks", date: "2027-01-05T18:00:00Z",
    subject: "Re: Opening packet · 26-4821",
    body: "Hi Morgan,\n\nThanks for checking in. We’re still waiting on the signed amendment. I’ll let you know when it comes in.\n\nThanks,\nHayden",
  },
  {
    id: "oak-03", sender: "Taylor Vale", date: "2027-01-06T17:00:00Z",
    subject: "Payoff demand for 4821 Oakridge Dr",
    body: "Hi Hayden,\n\nThe payoff demand is now on file. [Bank details omitted from preview.]\n\nTaylor",
  },
  {
    id: "oak-04", sender: "Devon Bell", date: "2027-01-07T19:00:00Z",
    subject: "4821 Oakridge Dr · Oakridge Village HOA",
    body: "Hi Hayden,\n\nWe’re still waiting on the HOA demand from Oakridge Village HOA. The association has not given us a delivery date.\n\nDevon",
  },
  {
    id: "oak-05", sender: "Morgan Lane", date: "2027-01-08T18:00:00Z",
    subject: "Friday status · 26-4821",
    body: "Hi Hayden,\n\nAny update on the amendment or HOA demand before next Friday’s close? Please send a short status when you have a chance.\n\nMorgan",
  },
  {
    id: "oak-06", sender: "Taylor Vale", date: "2027-01-08T19:00:00Z",
    subject: "Updated payoff instructions · 26-4821", needsReview: true,
    body: "Hi Hayden,\n\n[Changed bank details omitted from preview.]\n\nTaylor",
  },
  {
    id: "bal-01", sender: "Morgan Lane", date: "2027-01-04T16:00:00Z",
    subject: "Opening packet · 26-4838",
    body: "Hi Hayden,\n\nCould you send the deposit receipt after intake? Please send the insurance binder when it comes in.\n\nMorgan",
  },
  {
    id: "bal-02", sender: "Hayden Brooks", date: "2027-01-05T18:00:00Z",
    subject: "1142 Balboa Blvd · File update",
    body: "Hi Morgan,\n\nWe received the deposit receipt. I’ll follow up on the insurance binder and keep you posted.\n\nThanks,\nHayden",
  },
  {
    id: "bal-03", sender: "Taylor Vale", date: "2027-01-06T17:00:00Z",
    subject: "Payoff demand · 26-4838",
    body: "Hi Hayden,\n\nThe payoff demand is now on file. [Bank details omitted from preview.]\n\nTaylor",
  },
  {
    id: "bal-04", sender: "Taylor Vale", date: "2027-01-07T18:00:00Z",
    subject: "Re: Payoff demand · 26-4838",
    body: "Hi Hayden,\n\nThe payoff demand is still current as of today. [Bank details omitted from preview.]\n\nTaylor",
  },
  {
    id: "bal-05", sender: "Morgan Lane", date: "2027-01-08T17:00:00Z",
    subject: "Status for 1142 Balboa Blvd",
    body: "Hi Hayden,\n\nDo you have a file update for the buyer? The insurance binder is still outstanding on our end.\n\nMorgan",
  },
  {
    id: "bal-06", sender: "Taylor Vale", date: "2027-01-08T18:00:00Z",
    subject: "Payoff email · 26-4838", needsReview: true,
    body: "Hi Hayden,\n\nHere is the payoff status you requested. The demand date is unchanged.\n\nTaylor",
  },
  {
    id: "unmatched-01", sender: "Remy West", date: "2027-01-08T16:00:00Z",
    subject: "Office hours next week",
    body: "Hi Hayden,\n\nThe front desk will open at 9 on Monday. Please use the main entrance.\n\nRemy",
  },
];
