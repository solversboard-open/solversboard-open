// Ready-made letters to start from, each with a small made-up list. Lines: '# ' heading, '> ' to the right, '^ ' in the middle, '**' bold.
const read = s => s.trim().split('\n').map(l => { const m = /^(# |## |> |\^ |- )?(.*)$/.exec(l), k = (m[1] ?? '').trim(), c = m[2].split('**').map((text, i) => ({ text, ...(i % 2 && { b: true }) })).filter(p => p.text); return { ...(k[0] === '#' ? { t: 'h', level: k.length } : k === '-' ? { t: 'li', level: 0, ordered: false } : { t: 'p' }), ...(k === '>' ? { align: 'right' } : k === '^' ? { align: 'center' } : {}), c }; });
const L = (text, cols, rows, words = {}) => ({ blocks: read(text), list: { cols, head: true, rows: rows.map(v => ({ v })) }, words });
export const STARTS = {
  invite: () => L(`> {today}

{name}
{address}

Dear {name},

**Invitation to {event}**

It is our pleasure to invite you to {event} on {event date} at {event place}. We start at {event time}.

{if guests}You are welcome to bring {guests} guest(s) with you.{else}This invitation is for one person.{end}

Please let us know by {answer by} whether you can come. Call or write to {phone to answer}.

We look forward to seeing you.

Yours sincerely,
{signature}
{sender}`, ['Name', 'Address', 'Guests', 'Phone'], [['Mrs Ada Obi', '12 Main Street, Enugu', '2', '0803 000 0001'], ['Mr Tunde Bello', '4 Market Road, Ibadan', '', '0803 000 0002'], ['Dr Amina Yusuf', '', '1', '0803 000 0003']], { event: { text: 'our end of year dinner' }, 'event date': { text: 'Saturday 18 December' }, 'event place': { text: 'the Town Hall' }, 'event time': { text: '5 pm' }, 'answer by': { text: '10 December' }, 'phone to answer': { text: '0800 000 0000' }, sender: { text: 'The organising committee' } }),
  reminder: () => L(`> {today}

{name}
{address}

Dear {name},

**Friendly reminder: {what for}**

Our records show that you still owe **{currency}{balance}** ({balance in words} {currency name} only) for {what for}. The payment was due on {due date}.

{if balance >= 50000}If you would like to pay in parts, please talk to us before {due date}, and we will agree on a plan together.{end}

Please pay to: {pay to}

If you have paid already, thank you, and please send us the receipt so that we can correct our records.

Yours sincerely,
{signature}
{sender}`, ['Name', 'Address', 'Balance', 'Due date', 'Phone'], [['Ada Obi', '12 Main Street, Enugu', '45000', '2027-01-15', '0803 000 0001'], ['Tunde Bello', '4 Market Road, Ibadan', '120000', '2027-01-15', '0803 000 0002'], ['Amina Yusuf', '', '8500', '2027-01-31', '0803 000 0003']], { 'what for': { text: 'second term fees' }, currency: { text: '₦' }, 'currency name': { text: 'naira' }, 'balance in words': { from: 'col', col: 'Balance', as: 'say' }, 'pay to': { text: '[bank, account name and number]' }, sender: { text: 'The accounts office' } }),
  thanks: () => L(`> {today}

Dear {name},

**Thank you for your gift**

We received your gift of **{currency}{amount}** on {date given}. Thank you very much.

{if message}{message}{else}Your gift helps us to go on with our work this year.{end}

With warm regards,
{signature}
{sender}`, ['Name', 'Amount', 'Date given', 'Message', 'Email'], [['Ada Obi', '25000', '2027-02-03', 'With it we bought books for twelve children.', 'ada@example.com'], ['Bello & Sons', '150000', '2027-02-10', '', 'office@example.com'], ['Amina Yusuf', '5000', '2027-02-12', '', 'amina@example.com']], { currency: { text: '₦' }, sender: { text: 'The treasurer' } }),
  meeting: () => L(`> {today}

Dear {name},

# Notice of meeting

You are invited to the {meeting} on {meeting date} at {meeting time}, at {meeting place}.

We will talk about:
- {first topic}
- {second topic}
- Any other business

{if role = member}As a member you can vote. Please come on time.{else}You are welcome to listen and to ask questions.{end}

{signature}
{sender}`, ['Name', 'Role', 'Phone'], [['Ada Obi', 'Member', '0803 000 0001'], ['Tunde Bello', 'Guest', '0803 000 0002'], ['Amina Yusuf', 'Member', '0803 000 0003']], { meeting: { text: 'yearly general meeting' }, 'meeting date': { text: 'Saturday 20 March' }, 'meeting time': { text: '10 am' }, 'meeting place': { text: 'the school hall' }, 'first topic': { text: 'Report of the treasurer' }, 'second topic': { text: 'Plans for next year' }, sender: { text: 'The secretary' } }),
  admission: () => L(`> {today}
> Number: {letter number}

{name}

Dear {first name},

**Offer of a place: {class}**

We are happy to offer you a place in **{class}** for the {year} year. School starts on {start date}.

Please bring these on the first day:
- this letter
- your birth certificate
- your last report card
- {if boarding = yes}your bedding and a small box with a lock{end}

To keep the place, please pay the first fees of {currency}{first fees} by {pay by}.

We look forward to meeting you.

{signature}
{sender}`, ['Name', 'Class', 'Boarding', 'First fees'], [['Chidi Okafor', 'JSS 1', 'yes', '85000'], ['Fatima Bala', 'JSS 1', 'no', '60000'], ['Bolu Ade', 'SSS 1', 'yes', '95000']], { 'letter number': { from: 'number' }, year: { text: '2027/2028' }, 'start date': { text: '13 September 2027' }, 'pay by': { text: '27 August 2027' }, currency: { text: '₦' }, sender: { text: 'The principal' } }),
  interview: () => L(`> {today}

Dear {name},

**Interview for the post of {job}**

Thank you for applying. We would like to meet you on **{interview day}** at **{interview time}**.

{if place = online}The interview is online. We will send you the link the day before.{else}Please come to {place} and ask for {ask for}.{end}

Please bring your certificates and one form of identification. If the time doesn’t suit you, call us on {our phone}.

Yours sincerely,
{signature}
{sender}`, ['Name', 'Job', 'Interview day', 'Interview time', 'Place', 'Email'], [['Ada Obi', 'Sales assistant', '2027-03-02', '9:00', 'our office at 5 Broad Street', 'ada@example.com'], ['Tunde Bello', 'Driver', '2027-03-02', '9:40', 'our office at 5 Broad Street', 'tunde@example.com'], ['Amina Yusuf', 'Bookkeeper', '2027-03-03', '11:00', 'online', 'amina@example.com']], { 'ask for': { text: 'Mrs Eze' }, 'our phone': { text: '0800 000 0000' }, sender: { text: 'The manager' } }),
  proof: () => L(`> {today}

# To whom it may concern

This is to say that **{name}**, staff number {staff number}, has worked with us as {job} since {start date}{if end date} until {end date}{end}.

{if note}{note}{end}

You are welcome to call us on {our phone} if you have questions.

{signature}
{sender}`, ['Name', 'Staff number', 'Job', 'Start date', 'End date', 'Note'], [['Ada Obi', 'S-014', 'a cashier', '2021-05-03', '', ''], ['Tunde Bello', 'S-009', 'a driver', '2019-01-14', '2026-11-30', 'Always on time, and careful with the vehicle.'], ['Amina Yusuf', 'S-021', 'a bookkeeper', '2023-08-01', '', '']], { 'our phone': { text: '0800 000 0000' }, sender: { text: 'The manager' } }),
  trip: () => L(`# Permission for a school trip

Dear parent of **{student}**,

{class} will visit {where} on {trip date}. We leave at {leave at} and come back at about {back at}. The cost is {currency}{cost}.

{if allergies}Our records say: **{allergies}**. Please tell us if this has changed.{end}

{if swimming = yes}{student} may swim, according to our records.{else}{student} will not go into the water.{end}

Please sign and send this page back by {answer by}.

I allow {student} to go on this trip.


Name: ______________________________   Phone: ____________________


Signature: __________________________   Date: _____________________`, ['Student', 'Class', 'Allergies', 'Swimming'], [['Chidi Okafor', 'Primary 5', 'peanuts', 'yes'], ['Fatima Bala', 'Primary 5', '', 'no'], ['Bolu Ade', 'Primary 6', '', 'yes']], { where: { text: 'the river park' }, 'trip date': { text: 'Friday 14 May' }, 'leave at': { text: '8 am' }, 'back at': { text: '4 pm' }, currency: { text: '₦' }, cost: { text: '3,000' }, 'answer by': { text: 'Monday 10 May' } }),
};
