// Ready-made presentations. Words in [brackets] are there to be replaced; the check reminds of the ones left over.
const table = (...rows) => ({ k: 'table', rows: rows.map(r => r.split(' | ')) }), chart = (kind, ...rows) => ({ k: 'chart', chart: kind, rows: rows.map(r => r.split(' | ')) });
/** slides: [layout, { place: words or a box }, more]. */
export const STARTERS = [
  { id: 'school', name: 'School project', look: 'corner', color: '#1d4ed8', slides: [
    ['cover', { t: '[Name of the project]', s: '[Your names]\n[Class and school]' }, { notes: 'Greet everybody and say who you are.' }],
    ['text', { t: 'What we wanted to find out', 0: '[The question in one sentence]\nWhy it matters to us\nWhat we thought the answer would be' }, { steps: true }],
    ['side', { t: 'How we did it', 0: '[What we used]\n[What we did first]\n[What we did then]\n[How we measured]' }],
    ['text', { t: 'What we found', 0: chart('column', 'Group | Result', '[Group A] | 12', '[Group B] | 18', '[Group C] | 9') }, { notes: 'Point at the highest and the lowest column.' }],
    ['two', { t: 'What went well, what was hard', 0: '**Went well**\n[First thing]\n[Second thing]', 1: '**Was hard**\n[First thing]\n[Second thing]' }],
    ['fact', { 0: '[18]', s: '[What this number means for us]' }],
    ['text', { t: 'What we learned', 0: '[The answer to our question]\n[What surprised us]\n[What we would do differently]' }, { steps: true }],
    ['section', { t: 'Thank you', s: 'Do you have any questions?' }]] },
  { id: 'pitch', name: 'Business idea', look: 'full', color: '#0f766e', slides: [
    ['cover', { t: '[Business name]', s: '[What you do, for whom, in one sentence]' }],
    ['text', { t: 'The problem', 0: '[Who has the problem]\n[What it costs them today]\n[What they use instead]' }],
    ['side', { t: 'What we offer', 0: '[The product or service]\n[What is better about it]\n[What customers say]' }],
    ['three', { t: 'How it works', 0: '**1. Order**\n[What the customer does]', 1: '**2. Make**\n[What you do]', 2: '**3. Deliver**\n[How it reaches them]' }],
    ['fact', { 0: '[2,400]', s: '[How many customers you can reach in the first year, and where the number comes from]' }],
    ['text', { t: 'Sales so far', 0: chart('column', 'Month | Sales', 'Jan | 120000', 'Feb | 180000', 'Mar | 260000', 'Apr | 310000') }, { notes: 'Replace these example numbers with your own.' }],
    ['text', { t: 'What the money is for', 0: table('What | Amount', '[Machine] | 450,000', '[Material for three months] | 300,000', '[Transport] | 120,000', '**Together** | **870,000**') }],
    ['two', { t: 'Who we are', 0: '**[Name]**\n[What this person does]\n[Experience]', 1: '**[Name]**\n[What this person does]\n[Experience]' }],
    ['section', { t: 'What we ask for', s: '[The amount or the help, and what you give in return]\n[Phone] · [Email]' }]] },
  { id: 'lesson', name: 'Lesson', look: 'band', color: '#6d28d9', slides: [
    ['cover', { t: '[Topic]', s: '[Subject] · [Class]' }],
    ['text', { t: 'Today you will learn', 0: '[First thing they can do afterwards]\n[Second thing]\n[Third thing]' }],
    ['quote', { 0: '[A question to begin with]', s: 'Talk with your neighbour for two minutes' }],
    ['side', { t: '[The new idea]', 0: '[Explain it in one sentence]\n[An example from daily life]\n[A second example]' }],
    ['two', { t: 'An example, step by step', 0: { text: '[First step]\n[Second step]\n[Third step]', list: 'num' }, 1: '[What to look out for]\n[A common mistake]' }, { steps: true }],
    ['text', { t: 'Now you', 0: { text: '[First exercise]\n[Second exercise]\n[A harder one for those who are ready]', list: 'num' } }],
    ['text', { t: 'Homework', 0: '[What to do]\n[Until when]' }]] },
  { id: 'defence', name: 'Thesis or research', look: 'classic', color: '#334155', slides: [
    ['cover', { t: '[Title of the thesis]', s: '[Your name] · [Matric number]\nSupervisor: [Name]\n[Department, university, date]' }],
    ['text', { t: 'Outline', 0: { text: 'Background and problem\nAim and objectives\nMethod\nResults\nDiscussion\nConclusion and recommendations', list: 'num' } }],
    ['text', { t: 'Background and problem', 0: '[What is known]\n[What is not known]\n[Why that is a problem]' }],
    ['text', { t: 'Aim and objectives', 0: '[The aim in one sentence]\n  [First objective]\n  [Second objective]\n  [Third objective]' }],
    ['two', { t: 'Method', 0: '**Data**\n[Where and when]\n[Who or what, how many]\n[How they were chosen]', 1: '**Analysis**\n[What was measured]\n[Which test]\n[Which program]' }],
    ['text', { t: 'Results', 0: table('Group | n | Mean | p', '[Control] | 40 | 12.4 | ', '[Treatment] | 42 | 15.1 | 0.03') }],
    ['text', { t: 'Results as a chart', 0: chart('bar', 'Group | Mean', '[Control] | 12.4', '[Treatment] | 15.1') }],
    ['text', { t: 'Discussion', 0: '[What the results mean]\n[How they compare with earlier work]\n[Limits of this study]' }],
    ['text', { t: 'Conclusion and recommendations', 0: '[The answer to the aim]\n[What should be done]\n[What should be studied next]' }],
    ['section', { t: 'Thank you', s: 'I welcome your questions' }]] },
  { id: 'report', name: 'Report to a meeting', look: 'side', color: '#1d4ed8', slides: [
    ['cover', { t: '[Name of the report]', s: '[Organisation] · [Period]\n[Your name]' }],
    ['fact', { 0: '[+12 %]', s: '[The most important result of this period, in one sentence]' }],
    ['text', { t: 'What we did', 0: '[First]\n[Second]\n[Third]' }],
    ['text', { t: 'The numbers', 0: chart('line', 'Month | This year | Last year', 'Jan | 42 | 38', 'Feb | 45 | 41', 'Mar | 51 | 40', 'Apr | 49 | 44', 'May | 58 | 47', 'Jun | 62 | 49') }],
    ['text', { t: 'Money', 0: table('What | Planned | Spent', '[Salaries] | 500,000 | 495,000', '[Rent] | 120,000 | 120,000', '[Transport] | 80,000 | 96,000') }],
    ['two', { t: 'Problems and what we do about them', 0: '**Problem**\n[First]\n[Second]', 1: '**What we do**\n[First]\n[Second]' }],
    ['text', { t: 'Next steps', 0: '[What] · [who] · [until when]\n[What] · [who] · [until when]' }],
    ['text', { t: 'What the meeting should decide', 0: { text: '[First decision]\n[Second decision]', list: 'num' } }]] },
  { id: 'product', name: 'Product or service', look: 'card', color: '#be185d', slides: [
    ['cover', { t: '[Product]', s: '[Why people like it, in one sentence]' }],
    ['flip', { t: 'What it is', 1: '[What it does]\n[What it is made of]\n[Who it is for]' }],
    ['three', { t: 'Three good reasons', 0: '**[Reason]**\n[Why]', 1: '**[Reason]**\n[Why]', 2: '**[Reason]**\n[Why]' }],
    ['four', { t: 'Looks and colours' }],
    ['text', { t: 'Prices', 0: table('What | Price', '[Small] | [2,500]', '[Medium] | [4,000]', '[Large] | [6,500]') }],
    ['quote', { 0: '“[What a customer said]”', s: '[Name of the customer]' }],
    ['section', { t: 'Order today', s: '[Phone] · [Where to find us]' }]] },
  { id: 'photos', name: 'Photos with words', look: 'night', color: '#b45309', slides: [
    ['cover', { t: '[Name or event]', s: '[Date and place]' }], ['big', { t: '[What the picture shows]' }], ['big', { t: '[What the picture shows]' }], ['four', { t: '[A few moments]' }], ['quote', { 0: '[A sentence to remember]', s: '[Who said it]' }], ['big', { t: '[The last picture]' }]] },
];
