// Ready-made grades, score parts, subjects, ratings and comments. All can be changed in the app. The grade scales are common versions, not official ones.
const scale = s => s.split('|').map(x => { const [min, grade, remark = ''] = x.split(':'); return { min: +min, grade, remark }; });
export const SCALES = {
  waec: scale('75:A1:Excellent|70:B2:Very good|65:B3:Good|60:C4:Credit|55:C5:Credit|50:C6:Credit|45:D7:Pass|40:E8:Pass|0:F9:Fail'),
  af: scale('70:A:Excellent|60:B:Very good|50:C:Good|45:D:Fair|40:E:Pass|0:F:Fail'),
  us: scale('90:A:Excellent|80:B:Good|70:C:Satisfactory|60:D:Needs improvement|0:F:Fail'),
  usplus: scale('97:A+:Excellent|93:A:Excellent|90:A-:Excellent|87:B+:Good|83:B:Good|80:B-:Good|77:C+:Satisfactory|73:C:Satisfactory|70:C-:Satisfactory|67:D+:Needs improvement|63:D:Needs improvement|60:D-:Needs improvement|0:F:Fail'),
  kenya: scale('80:A:Excellent|75:A-:Very good|70:B+:Very good|65:B:Good|60:B-:Good|55:C+:Average|50:C:Average|45:C-:Average|40:D+:Below average|35:D:Below average|30:D-:Weak|0:E:Weak'),
  india: scale('91:A1:Outstanding|81:A2:Excellent|71:B1:Very good|61:B2:Good|51:C1:Fair|41:C2:Average|33:D:Pass|0:E:Needs improvement'),
  star: scale('90:A*:Outstanding|80:A:Excellent|70:B:Very good|60:C:Good|50:D:Satisfactory|40:E:Pass|0:U:Ungraded'),
  words: scale('80:Excellent|65:Very good|50:Good|40:Fair|0:Needs help'),
};
export const PASS = { waec: 40, af: 40, us: 60, usplus: 60, kenya: 40, india: 33, star: 40, words: 40 };
export const PARTS = { '40-60': [['Tests', 40], ['Exam', 60]], '20-20-60': [['1st test', 20], ['2nd test', 20], ['Exam', 60]], '10-10-20-60': [['Classwork', 10], ['Homework', 10], ['Test', 20], ['Exam', 60]], '30-70': [['Class score', 30], ['Exam', 70]], '50-50': [['Class score', 50], ['Exam', 50]], '100': [['Score', 100]] };
export const SUBJECTS = {
  primary: ['English', 'Mathematics', 'Science', 'Social Studies', 'Religious Studies', 'Computer Studies', 'Physical and Health Education', 'Art', 'Handwriting', 'Agricultural Science', 'Home Economics', 'Music'],
  junior: ['English', 'Mathematics', 'Basic Science', 'Basic Technology', 'Social Studies', 'Civic Education', 'Computer Studies', 'Business Studies', 'Religious Studies', 'Physical and Health Education', 'Agricultural Science', 'Home Economics', 'Cultural and Creative Arts', 'French'],
  science: ['English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Further Mathematics', 'Geography', 'Computer Studies', 'Agricultural Science', 'Civic Education'],
  arts: ['English', 'Mathematics', 'Literature in English', 'Government', 'History', 'Religious Studies', 'Economics', 'Geography', 'Civic Education', 'French'],
  business: ['English', 'Mathematics', 'Economics', 'Accounting', 'Commerce', 'Government', 'Office Practice', 'Computer Studies', 'Civic Education'],
};
export const TRAITS = ['Punctuality', 'Neatness', 'Politeness', 'Honesty', 'Attention in class', 'Working with others', 'Handwriting', 'Sports', 'Speaking', 'Creativity'];
export const SAYS_T = [[80, 'An excellent result. Keep it up.'], [65, 'A very good result. Keep working hard.'], [50, 'A good effort. There is room to do even better.'], [40, 'A fair result. More practice at home will help.'], [0, 'More effort is needed. Please support revision at home every day.']];
export const SAYS_H = [[80, 'Outstanding. The school is proud of you.'], [65, 'Very good work.'], [50, 'Good. Aim higher next term.'], [40, 'You can do better. Work harder next term.'], [0, 'Please meet the class teacher to agree on extra help.']];
