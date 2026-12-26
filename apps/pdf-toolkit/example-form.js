// A small form to try the app with, made on the spot.
export async function exampleForm({ PDFDocument, StandardFonts, rgb }) {
  const pdf = await PDFDocument.create(), page = pdf.addPage([595, 760]), font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold), form = pdf.getForm(), ink = rgb(0.12, 0.06, 0.22), soft = rgb(0.42, 0.38, 0.5);
  const say = (s, x, y, size = 11, f = font, color = ink) => page.drawText(s, { x, y, size, font: f, color }), box = (name, x, y, width, height = 24) => { const b = form.createTextField(name); b.addToPage(page, { x, y, width, height, borderWidth: 0.8, borderColor: rgb(0.7, 0.65, 0.8), backgroundColor: rgb(1, 1, 1) }); return b; };
  page.drawRectangle({ x: 0, y: 690, width: 595, height: 70, color: rgb(0.93, 0.91, 0.99) }); say('Library membership', 50, 722, 22, bold); say('Example form', 50, 704, 10, font, soft);
  for (const [name, x, y, w] of [['Full name', 50, 630, 495], ['Address', 50, 575, 495], ['Phone', 50, 520, 235], ['E-mail', 310, 520, 235], ['Date of birth', 50, 465, 235]]) { say(name, x, y + 29, 10, bold); box(name, x, y, w); }
  say('I would like to borrow', 50, 430, 10, bold); ['Books', 'Films', 'Music', 'Newspapers'].forEach((s, i) => { const c = form.createCheckBox(s); c.addToPage(page, { x: 50 + i * 125, y: 402, width: 16, height: 16, borderWidth: 0.8, borderColor: rgb(0.5, 0.4, 0.7) }); say(s, 72 + i * 125, 406); });
  say('Anything we should know?', 50, 370, 10, bold); box('Notes', 50, 290, 495, 72).enableMultiline(); say('I will take good care of what I borrow and bring it back in time.', 50, 250);
  for (const [s, x] of [['Date', 50], ['Signature', 310]]) { page.drawLine({ start: { x, y: 180 }, end: { x: x + 235, y: 180 }, thickness: 0.8, color: soft }); say(s, x, 166, 10, font, soft); } say('There are no boxes here: add the date and your signature with the buttons.', 50, 130, 9, font, soft);
  return new File([await pdf.save()], 'example-form.pdf', { type: 'application/pdf' });
}
