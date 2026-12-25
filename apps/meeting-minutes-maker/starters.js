// Ready-made agendas: name of the kind of meeting and its points as [title, minutes].
export const STARTERS = [
  { id: 'team', name: 'Team meeting', items: [['News from everyone', 10], ['Work in progress', 20], ['Problems and help needed', 15], ['Plans until the next meeting', 10], ['Any other business', 5]] },
  { id: 'committee', name: 'Committee or board', items: [['Opening and apologies', 5], ['Minutes of the last meeting', 5], ['Matters arising', 10], ['Report of the chair', 10], ['Report of the treasurer', 15], ['New matters', 30], ['Any other business', 10]] },
  { id: 'general', name: 'Yearly general meeting', items: [['Opening, apologies and quorum', 10], ['Minutes of the last general meeting', 5], ['Report of the year', 20], ['Accounts of the year', 20], ['Election of officers', 30], ['Fees for the coming year', 15], ['Motions from members', 20], ['Any other business', 10]] },
  { id: 'community', name: 'Community or association', items: [['Opening', 5], ['Minutes of the last meeting', 10], ['Money received and spent', 15], ['Welfare of members', 15], ['Projects', 30], ['Security', 15], ['Any other business', 10]] },
  { id: 'project', name: 'Project meeting', items: [['Where we are', 10], ['Dates and milestones', 15], ['Costs', 10], ['Risks', 15], ['Changes to agree', 15], ['Next steps', 10]] },
  { id: 'school', name: 'Parents and teachers', items: [['Welcome', 5], ['Minutes of the last meeting', 5], ['Report of the head teacher', 15], ['Money and fees', 15], ['School projects', 20], ['Questions from parents', 20], ['Any other business', 5]] },
  { id: 'two', name: 'Talk between two people', items: [['How things are going', 10], ['What went well', 5], ['What is in the way', 10], ['Goals until next time', 10]] },
];
