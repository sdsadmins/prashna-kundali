import { useState, useEffect } from 'react';
import { useI18n } from '../i18n/useI18n';
import { tr, loc } from '../i18n/tr';

// Monochrome line icons (no emoji): colour comes from the parent text colour
const Ico = ({ d, size = 14, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round" className={`inline-block flex-shrink-0 ${className}`} aria-hidden="true">
    {d.split('|').map((p, i) => <path key={i} d={p} />)}
  </svg>
);
const IC = {
  alert: 'M12 3 2.5 20h19L12 3z|M12 10v4|M12 17.2v.3',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z|M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8|M12 16.7v.3',
  chevron: 'M9 6l6 6-6 6',
  x: 'M6 6l12 12|M18 6 6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15z|M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5|M8 7.5h8',
};

// Grouped categories with bilingual labels and dropdown hints
const QUESTION_CATEGORY_GROUPS = [
  { group: { en: 'Personal & Family', mr: 'वैयक्तिक आणि कुटुंब', hi: 'व्यक्तिगत और परिवार' }, items: [
    { key: 'marriage', en: 'Marriage', mr: 'विवाह', hi: 'विवाह', hint: { en: 'Will I get married?', mr: 'लग्न होईल का?', hi: 'क्या मेरा विवाह होगा?' } },
    { key: 'divorce', en: 'Divorce / Separation', mr: 'घटस्फोट', hi: 'तलाक', hint: { en: 'Will separation happen?', mr: 'विभक्त होईल का?', hi: 'क्या अलगाव होगा?' } },
    { key: 'reconciliation', en: 'Reconciliation', mr: 'पुनर्मिलन', hi: 'पुनर्मिलन', hint: { en: 'Will we reunite?', mr: 'पुन्हा एकत्र येऊ का?', hi: 'क्या हम फिर से एक होंगे?' } },
    { key: 'love', en: 'Love / Romance', mr: 'प्रेम', hi: 'प्रेम', hint: { en: 'Will love succeed?', mr: 'प्रेम यशस्वी होईल?', hi: 'क्या प्रेम सफल होगा?' } },
    { key: 'children', en: 'Children', mr: 'अपत्य', hi: 'संतान', hint: { en: 'Will I have children?', mr: 'मूल होईल का?', hi: 'क्या संतान होगी?' } },
    { key: 'pregnancy', en: 'Pregnancy', mr: 'गर्भधारणा', hi: 'गर्भधारण', hint: { en: 'Will I conceive?', mr: 'गर्भधारणा होईल?', hi: 'क्या गर्भधारण होगा?' } },
    { key: 'missing_person', en: 'Missing Person', mr: 'बेपत्ता व्यक्ती', hi: 'लापता व्यक्ति', hint: { en: 'Will they return?', mr: 'ते परत येतील?', hi: 'क्या वे लौटेंगे?' } },
  ]},
  { group: { en: 'Career & Finance', mr: 'करिअर आणि अर्थ', hi: 'करियर और वित्त' }, items: [
    { key: 'job', en: 'Job / Career', mr: 'नोकरी', hi: 'नौकरी', hint: { en: 'Will I get the job?', mr: 'नोकरी मिळेल?', hi: 'क्या नौकरी मिलेगी?' } },
    { key: 'promotion', en: 'Promotion', mr: 'पदोन्नती', hi: 'पदोन्नति', hint: { en: 'Will I get promoted?', mr: 'पदोन्नती होईल?', hi: 'क्या पदोन्नति होगी?' } },
    { key: 'transfer', en: 'Transfer', mr: 'बदली', hi: 'तबादला', hint: { en: 'Will I get transferred?', mr: 'बदली होईल?', hi: 'क्या तबादला होगा?' } },
    { key: 'reinstatement', en: 'Reinstatement', mr: 'पुनर्स्थापना', hi: 'बहाली', hint: { en: 'Will I get my job back?', mr: 'नोकरी परत मिळेल?', hi: 'क्या नौकरी वापस मिलेगी?' } },
    { key: 'business', en: 'Business', mr: 'व्यवसाय', hi: 'व्यापार', hint: { en: 'Will business succeed?', mr: 'व्यवसाय यशस्वी होईल?', hi: 'क्या व्यापार सफल होगा?' } },
    { key: 'partnership', en: 'Partnership', mr: 'भागीदारी', hi: 'साझेदारी', hint: { en: 'Will partnership work?', mr: 'भागीदारी यशस्वी?', hi: 'क्या साझेदारी सफल होगी?' } },
    { key: 'finance', en: 'Finance / Money', mr: 'आर्थिक', hi: 'वित्त / धन', hint: { en: 'Will I get money?', mr: 'पैसे मिळतील?', hi: 'क्या धन मिलेगा?' } },
    { key: 'loan_repayment', en: 'Loan Repayment', mr: 'कर्ज फेड', hi: 'ऋण चुकौती', hint: { en: 'Will loan be repaid?', mr: 'कर्ज फिटेल?', hi: 'क्या ऋण चुक जाएगा?' } },
    { key: 'borrowing', en: 'Borrowing', mr: 'उधारी', hi: 'उधार', hint: { en: 'Will I get a loan?', mr: 'कर्ज मिळेल?', hi: 'क्या ऋण मिलेगा?' } },
    { key: 'debt_recovery', en: 'Debt Recovery', mr: 'कर्ज वसुली', hi: 'ऋण वसूली', hint: { en: 'Will debtor pay back?', mr: 'कर्जदार पैसे देईल?', hi: 'क्या कर्जदार पैसे लौटाएगा?' } },
    { key: 'government_benefit', en: 'Government Benefit', mr: 'शासकीय लाभ', hi: 'सरकारी लाभ', hint: { en: 'Pension, subsidy, grant?', mr: 'पेन्शन, अनुदान?', hi: 'पेंशन, सब्सिडी, अनुदान?' } },
    { key: 'inheritance', en: 'Inheritance', mr: 'वारसा', hi: 'विरासत', hint: { en: 'Will I receive inheritance?', mr: 'वारसा मिळेल?', hi: 'क्या विरासत मिलेगी?' } },
    { key: 'lottery', en: 'Lottery / Speculation', mr: 'लॉटरी / सट्टा', hi: 'लॉटरी / सट्टा', hint: { en: 'Will I win?', mr: 'जिंकेन का?', hi: 'क्या मैं जीतूंगा?' } },
    { key: 'prosperity', en: 'Prosperity / Gains', mr: 'समृद्धी', hi: 'समृद्धि / लाभ', hint: { en: 'Will I prosper?', mr: 'समृद्धी होईल?', hi: 'क्या समृद्धि होगी?' } },
  ]},
  { group: { en: 'Education', mr: 'शिक्षण', hi: 'शिक्षा' }, items: [
    { key: 'education', en: 'Education', mr: 'शिक्षण', hi: 'शिक्षा', hint: { en: 'Will I pass exams?', mr: 'परीक्षा उत्तीर्ण होईल?', hi: 'क्या परीक्षा में उत्तीर्ण होऊंगा?' } },
    { key: 'higher_education', en: 'Higher Education', mr: 'उच्च शिक्षण', hi: 'उच्च शिक्षा', hint: { en: 'Masters, PhD admission?', mr: 'एमए, पीएचडी प्रवेश?', hi: 'मास्टर्स, पीएचडी प्रवेश?' } },
    { key: 'competitive_exam', en: 'Competitive Exam', mr: 'स्पर्धा परीक्षा', hi: 'प्रतियोगी परीक्षा', hint: { en: 'UPSC, MPSC, NEET, JEE...', mr: 'UPSC, MPSC, NEET...', hi: 'UPSC, MPSC, NEET, JEE...' } },
    { key: 'scholarship', en: 'Scholarship', mr: 'शिष्यवृत्ती', hi: 'छात्रवृत्ति', hint: { en: 'Will I get scholarship?', mr: 'शिष्यवृत्ती मिळेल?', hi: 'क्या छात्रवृत्ति मिलेगी?' } },
    { key: 'foreign_study', en: 'Foreign Study', mr: 'परदेशी शिक्षण', hi: 'विदेश में पढ़ाई', hint: { en: 'Study abroad admission?', mr: 'परदेशी शिक्षण मिळेल?', hi: 'क्या विदेश में प्रवेश मिलेगा?' } },
  ]},
  { group: { en: 'Health', mr: 'आरोग्य', hi: 'स्वास्थ्य' }, items: [
    { key: 'health', en: 'Health / Recovery', mr: 'आरोग्य', hi: 'स्वास्थ्य / रोगमुक्ति', hint: { en: 'Will I recover?', mr: 'बरे होईल?', hi: 'क्या मैं ठीक हो जाऊंगा?' } },
    { key: 'cure', en: 'Cure / Treatment', mr: 'उपचार', hi: 'इलाज / उपचार', hint: { en: 'Will treatment work?', mr: 'उपचार यशस्वी?', hi: 'क्या उपचार सफल होगा?' } },
    { key: 'surgery', en: 'Surgery', mr: 'शस्त्रक्रिया', hi: 'शल्य चिकित्सा', hint: { en: 'Will surgery succeed?', mr: 'शस्त्रक्रिया यशस्वी?', hi: 'क्या ऑपरेशन सफल होगा?' } },
  ]},
  { group: { en: 'Travel & Property', mr: 'प्रवास आणि मालमत्ता', hi: 'यात्रा और संपत्ति' }, items: [
    { key: 'travel', en: 'Travel', mr: 'प्रवास', hi: 'यात्रा', hint: { en: 'Will journey happen?', mr: 'प्रवास होईल?', hi: 'क्या यात्रा होगी?' } },
    { key: 'travel_safety', en: 'Travel Safety', mr: 'प्रवास सुरक्षा', hi: 'यात्रा सुरक्षा', hint: { en: 'Will journey be safe?', mr: 'प्रवास सुरक्षित?', hi: 'क्या यात्रा सुरक्षित रहेगी?' } },
    { key: 'foreign_travel', en: 'Foreign Travel', mr: 'परदेश प्रवास', hi: 'विदेश यात्रा', hint: { en: 'Visa, settle abroad?', mr: 'व्हिसा, परदेश?', hi: 'वीज़ा, विदेश में बसना?' } },
    { key: 'property', en: 'Property / House', mr: 'मालमत्ता', hi: 'संपत्ति / मकान', hint: { en: 'Will I buy/sell?', mr: 'खरेदी/विक्री होईल?', hi: 'क्या खरीद/बिक्री होगी?' } },
    { key: 'vehicle', en: 'Vehicle', mr: 'वाहन', hi: 'वाहन', hint: { en: 'Will I get a vehicle?', mr: 'वाहन मिळेल?', hi: 'क्या वाहन मिलेगा?' } },
  ]},
  { group: { en: 'Legal', mr: 'कायदेशीर', hi: 'कानूनी' }, items: [
    { key: 'legal', en: 'Legal / Court', mr: 'कायदेशीर', hi: 'कानूनी / अदालत', hint: { en: 'Will I win the case?', mr: 'केस जिंकेन?', hi: 'क्या मैं मुकदमा जीतूंगा?' } },
    { key: 'imprisonment', en: 'Imprisonment', mr: 'कारावास', hi: 'कारावास', hint: { en: 'Will they be jailed?', mr: 'तुरुंगवास होईल?', hi: 'क्या उन्हें जेल होगी?' } },
    { key: 'election', en: 'Election / Competition', mr: 'निवडणूक', hi: 'चुनाव / प्रतियोगिता', hint: { en: 'Will I/they win?', mr: 'जिंकतील का?', hi: 'क्या मैं/वे जीतेंगे?' } },
  ]},
  { group: { en: 'Other', mr: 'इतर', hi: 'अन्य' }, items: [
    { key: 'lost_item', en: 'Lost Item', mr: 'हरवलेली वस्तू', hi: 'खोई हुई वस्तु', hint: { en: 'Will I find it?', mr: 'सापडेल का?', hi: 'क्या वह मिलेगी?' } },
    { key: 'war', en: 'War / Conflict', mr: 'युद्ध / संघर्ष', hi: 'युद्ध / संघर्ष', hint: { en: 'Will war/conflict end?', mr: 'युद्ध संपेल?', hi: 'क्या युद्ध/संघर्ष समाप्त होगा?' } },
    { key: 'seva', en: 'Seva / Spiritual Service', mr: 'सेवा / आध्यात्मिक सेवा', hi: 'सेवा / आध्यात्मिक सेवा', hint: { en: 'Guru seva, dharma work?', mr: 'गुरु सेवा, धर्म कार्य?', hi: 'गुरु सेवा, धर्म कार्य?' } },
    { key: 'general', en: 'General', mr: 'सामान्य', hi: 'सामान्य', hint: { en: 'Any yes/no question', mr: 'कोणताही प्रश्न', hi: 'कोई भी हाँ/नहीं प्रश्न' } },
  ]},
];

// Rich keyword dictionary for auto-detection (EN + MR + HI)
// Priority: specific categories checked before general ones
const CATEGORY_KEYWORDS = {
  competitive_exam: [
    'competitive exam', 'competitive examination', 'upsc', 'mpsc', 'ssc', 'gate',
    'neet', 'jee', 'cat exam', 'entrance exam', 'civil service', 'ias', 'ips',
    'bank exam', 'railway exam', 'defence exam', 'nda', 'cds', 'clat',
    'स्पर्धा परीक्षा', 'प्रतियोगी परीक्षा', 'प्रवेश परीक्षा',
    'यूपीएससी', 'एमपीएससी',
  ],
  foreign_study: [
    'study abroad', 'foreign study', 'foreign university', 'overseas education',
    'ms abroad', 'mba abroad', 'gre', 'toefl', 'ielts', 'study visa',
    'परदेशी शिक्षण', 'विदेश में पढ़ाई',
  ],
  foreign_travel: [
    'abroad', 'foreign country', 'overseas', 'visa', 'immigration', 'emigrate',
    'green card', 'h1b', 'passport', 'settle abroad', 'go to usa', 'go to uk',
    'go to canada', 'go to australia', 'foreign land', 'foreign trip',
    'परदेश', 'परदेशात', 'विदेश', 'विदेश यात्रा', 'व्हिसा',
  ],
  higher_education: [
    'higher education', 'masters', 'phd', 'doctorate', 'post graduate',
    'postgraduate', 'mba', 'mtech', 'msc', 'ma degree',
    'उच्च शिक्षण', 'पदव्युत्तर', 'एमबीए',
  ],
  loan_repayment: [
    'loan repay', 'repay loan', 'loan repayment', 'pay off loan', 'emi',
    'mortgage repay', 'clear debt', 'settle loan',
    'कर्ज फेड', 'कर्ज फिटेल', 'लोन भरणे',
  ],
  debt_recovery: [
    'debt recovery', 'recover debt', 'money back from', 'debtor', 'owed money',
    'will he pay', 'will she pay', 'return my money', 'get money back',
    'कर्ज वसुली', 'पैसे परत', 'उधार परत',
  ],
  government_benefit: [
    'government benefit', 'pension', 'subsidy', 'government grant', 'sarkari',
    'govt scheme', 'government scheme', 'social security', 'provident fund', 'pf',
    'शासकीय लाभ', 'पेन्शन', 'अनुदान', 'सरकारी योजना',
  ],
  travel_safety: [
    'travel safe', 'journey safe', 'safe travel', 'travel safety', 'accident',
    'road safety', 'flight safe', 'dangerous journey',
    'प्रवास सुरक्षित', 'प्रवास सुरक्षा', 'अपघात',
  ],
  missing_person: [
    'missing person', 'missing child', 'missing husband', 'missing wife',
    'gone missing', 'disappeared', 'run away', 'absconding', 'whereabouts',
    'बेपत्ता', 'हरवलेली व्यक्ती', 'लापता', 'गायब',
  ],
  lost_item: [
    'lost item', 'lost thing', 'lost gold', 'lost ring', 'lost phone', 'lost wallet',
    'lost jewel', 'stolen', 'theft', 'missing item', 'find my', 'recover item',
    'हरवलेली वस्तू', 'चोरी', 'सापडेल', 'गहाळ',
    'खोया हुआ', 'चोरी हुआ',
  ],
  divorce: [
    'divorce', 'separation', 'split up', 'break up', 'breakup', 'alimony',
    'separate from', 'end marriage', 'leave husband', 'leave wife',
    'घटस्फोट', 'विभक्त', 'तलाक', 'अलगाव',
  ],
  reconciliation: [
    'reconcile', 'reconciliation', 'reunite', 'get back together', 'patch up',
    'make up with', 'come back to me',
    'पुनर्मिलन', 'परत येईल', 'एकत्र येऊ',
  ],
  surgery: [
    'surgery', 'operation', 'surgical', 'transplant', 'bypass', 'appendix',
    'knee replacement', 'hip replacement', 'c-section', 'cesarean',
    'शस्त्रक्रिया', 'ऑपरेशन', 'सर्जरी',
  ],
  cure: [
    'cure', 'treatment', 'therapy', 'medicine work', 'remedy', 'heal',
    'ayurvedic', 'homeopathy', 'chemotherapy',
    'उपचार', 'इलाज', 'दवाई',
  ],
  pregnancy: [
    'pregnant', 'pregnancy', 'conceive', 'conception', 'baby', 'expecting',
    'fertility', 'ivf', 'iui',
    'गर्भवती', 'गर्भधारणा', 'गर्भ',
  ],
  marriage: [
    'marry', 'marriage', 'married', 'wedding', 'spouse', 'wife', 'husband',
    'bride', 'groom', 'engagement', 'engaged', 'rishta', 'alliance',
    'nikah', 'shaadi', 'manglik', 'matrimony', 'wedlock', 'match',
    'विवाह', 'लग्न', 'नवरा', 'बायको', 'वधू', 'वर', 'साखरपुडा', 'मंगलसूत्र',
    'शादी', 'पत्नी', 'पति', 'दुल्हन', 'दूल्हा', 'रिश्ता', 'मंगनी',
  ],
  job: [
    'job', 'employment', 'career', 'position', 'hire', 'hired', 'get selected',
    'recruitment', 'interview', 'offer letter', 'joining', 'resign', 'placement',
    'naukri', 'नोकरी', 'कामावर', 'नियुक्ती', 'नौकरी', 'रोजगार',
  ],
  promotion: [
    'promotion', 'promoted', 'increment', 'raise', 'appraisal', 'hike',
    'पदोन्नती', 'वेतनवाढ', 'तरक्की',
  ],
  transfer: [
    'transfer', 'transferred', 'posting', 'relocation', 'deputation',
    'बदली', 'स्थानांतर', 'तबादला',
  ],
  reinstatement: [
    'reinstate', 'reinstatement', 'get job back', 'rejoin', 'suspended',
    'termination appeal', 'dismissal appeal',
    'पुनर्स्थापना', 'बहाली',
  ],
  finance: [
    'money', 'financial', 'income', 'earning', 'salary', 'payment', 'dues',
    'profit', 'revenue', 'wealth', 'rich',
    'पैसे', 'आर्थिक', 'उत्पन्न', 'कमाई', 'धन',
  ],
  borrowing: [
    'borrow', 'borrowing', 'loan', 'lend', 'credit', 'mortgage',
    'कर्ज', 'उधार', 'लोन',
  ],
  inheritance: [
    'inheritance', 'inherit', 'will property', 'ancestral', 'legacy',
    'father property', 'mother property', 'family property',
    'वारसा', 'पैतृक', 'विरासत',
  ],
  lottery: [
    'lottery', 'gamble', 'gambling', 'speculation', 'jackpot', 'raffle',
    'betting', 'satta', 'matka', 'lucky draw',
    'लॉटरी', 'सट्टा', 'जुगार', 'लकी ड्रॉ',
  ],
  prosperity: [
    'prosperity', 'prosper', 'flourish', 'gains', 'successful', 'success',
    'progress', 'growth',
    'समृद्धी', 'भरभराट', 'प्रगती', 'सफलता',
  ],
  education: [
    'education', 'exam', 'study', 'school', 'college', 'university', 'degree',
    'pass', 'fail', 'result', 'marks', 'grade', 'admission',
    'शिक्षण', 'परीक्षा', 'अभ्यास', 'शाळा', 'कॉलेज',
    'पढ़ाई', 'पास', 'फेल',
  ],
  scholarship: [
    'scholarship', 'stipend', 'fellowship', 'bursary', 'grant',
    'शिष्यवृत्ती', 'छात्रवृत्ती',
  ],
  health: [
    'health', 'sick', 'illness', 'disease', 'unwell', 'fever', 'diagnosed',
    'hospital', 'icu', 'critical', 'condition', 'survive', 'recover',
    'cancer', 'diabetes', 'heart', 'kidney', 'liver',
    'आरोग्य', 'आजार', 'तब्येत', 'बीमारी', 'स्वास्थ्य', 'बरे',
  ],
  children: [
    'child', 'son', 'daughter', 'kids', 'offspring',
    'मुलगा', 'मुलगी', 'अपत्य', 'बेटा', 'बेटी', 'संतान',
  ],
  property: [
    'property', 'house', 'flat', 'apartment', 'land', 'plot', 'real estate',
    'buy house', 'sell house', 'buy flat', 'sell flat', 'construction',
    'मालमत्ता', 'घर', 'फ्लॅट', 'जमीन', 'भूखंड',
  ],
  vehicle: [
    'vehicle', 'car', 'bike', 'scooter', 'motorcycle', 'truck', 'bus',
    'buy car', 'new car', 'new bike',
    'वाहन', 'गाडी', 'कार', 'बाइक', 'स्कूटर',
  ],
  legal: [
    'legal', 'court', 'case', 'lawsuit', 'litigation', 'advocate', 'lawyer',
    'judge', 'verdict', 'bail', 'acquit', 'trial', 'hearing',
    'कायदेशीर', 'न्यायालय', 'खटला', 'केस', 'वकील',
    'कोर्ट', 'मुकदमा',
  ],
  imprisonment: [
    'prison', 'jail', 'imprison', 'arrested', 'custody', 'detention',
    'behind bars', 'locked up', 'sentence',
    'कारावास', 'तुरुंग', 'अटक', 'जेल', 'कैद',
  ],
  election: [
    'election', 'vote', 'candidate', 'contest', 'political', 'win election',
    'निवडणूक', 'मतदान', 'उमेदवार', 'चुनाव',
  ],
  business: [
    'business', 'startup', 'start-up', 'enterprise', 'venture', 'company',
    'firm', 'shop', 'store', 'trade', 'commerce',
    'व्यवसाय', 'उद्योग', 'दुकान', 'व्यापार', 'कारोबार',
  ],
  partnership: [
    'partner', 'partnership', 'co-founder', 'joint venture', 'collaboration',
    'भागीदारी', 'साझेदारी',
  ],
  love: [
    'love', 'romance', 'relationship', 'boyfriend', 'girlfriend', 'dating',
    'affair', 'crush', 'propose',
    'प्रेम', 'प्रियकर', 'प्रेयसी', 'प्यार', 'इश्क',
  ],
  travel: [
    'travel', 'trip', 'journey', 'tour', 'visit', 'go to', 'moving',
    'प्रवास', 'सफर', 'यात्रा',
  ],
  war: [
    'war', 'conflict', 'battle', 'attack', 'invasion', 'ceasefire', 'peace',
    'military', 'army', 'troops', 'bombing', 'missile', 'nuclear',
    'iran', 'israel', 'russia', 'ukraine', 'pakistan', 'china',
    'युद्ध', 'संघर्ष', 'लढाई', 'हमला', 'शांती', 'जंग', 'हल्ला',
  ],
  seva: [
    'seva', 'service to guru', 'gurudev', 'guru seva', 'spiritual service',
    'ashram', 'dharma', 'dharma work', 'devotion', 'devotee', 'disciple',
    'secretary', 'personal secretary', 'serve guru', 'divine service',
    'सेवा', 'गुरुदेव', 'गुरु सेवा', 'आश्रम', 'धर्म', 'भक्ती', 'शिष्य',
  ],
};

// Priority order for auto-detection: specific before general
const DETECT_PRIORITY = [
  'competitive_exam', 'foreign_study', 'foreign_travel', 'higher_education',
  'loan_repayment', 'debt_recovery', 'government_benefit', 'travel_safety',
  'missing_person', 'lost_item',
  'divorce', 'reconciliation', 'surgery', 'cure', 'pregnancy',
  'seva', 'marriage', 'job', 'promotion', 'transfer', 'reinstatement',
  'finance', 'borrowing', 'inheritance', 'lottery', 'prosperity',
  'education', 'scholarship',
  'health', 'children', 'property', 'vehicle',
  'legal', 'imprisonment', 'election',
  'business', 'partnership', 'love', 'travel', 'war',
];

function detectCategory(text) {
  const normalized = text.toLowerCase();
  for (const cat of DETECT_PRIORITY) {
    const keywords = CATEGORY_KEYWORDS[cat] || [];
    for (const kw of keywords) {
      if (normalized.includes(kw.toLowerCase())) return cat;
    }
  }
  return null;
}

export default function QuestionForm({ onCalculate, isLoading, initialMode, onModeChange }) {
  const { t, lang } = useI18n();
  const [mode, setMode] = useState(initialMode || 'ank');

  const handleModeChange = (m) => {
    setMode(m);
    onModeChange?.(m);
  };
  const [question, setQuestion] = useState('');
  const [questionType, setQuestionType] = useState('yesno');
  const [options, setOptions] = useState([
    tr(lang, 'Yes', 'हो', 'हाँ'),
    tr(lang, 'No', 'नाही', 'नहीं'),
  ]);
  const [horaryNumber, setHoraryNumber] = useState('');
  const [arudhaNumber, setArudhaNumber] = useState('');
  const [questionCategory, setQuestionCategory] = useState('');
  const [kpQuestionType, setKpQuestionType] = useState('yesno');
  const [autoDetected, setAutoDetected] = useState(false);
  const [showCategoryHelp, setShowCategoryHelp] = useState(false);

  // Auto-detect category from question text
  useEffect(() => {
    if (mode === 'kp' && question.trim()) {
      const detected = detectCategory(question);
      if (detected) {
        setQuestionCategory(detected);
        setAutoDetected(true);
      } else {
        setAutoDetected(false);
      }
    } else {
      setAutoDetected(false);
    }
  }, [question, mode]);

  useEffect(() => {
    if (questionType === 'yesno') {
      setOptions([tr(lang, 'Yes', 'हो', 'हाँ'), tr(lang, 'No', 'नाही', 'नहीं')]);
    }
  }, [lang, questionType]);

  const handleTypeChange = (type) => {
    setQuestionType(type);
    if (type === 'yesno') {
      setOptions([tr(lang, 'Yes', 'हो', 'हाँ'), tr(lang, 'No', 'नाही', 'नहीं')]);
    } else {
      setOptions(['', '', '']);
    }
  };

  const addOption = () => {
    if (options.length < 12) setOptions([...options, '']);
  };

  const removeOption = (index) => {
    if (options.length > 2) setOptions(options.filter((_, i) => i !== index));
  };

  const updateOption = (index, value) => {
    const updated = [...options];
    updated[index] = value;
    setOptions(updated);
  };

  const allOptionsFilled = questionType === 'yesno' || options.every((o) => o.trim());

  const handleSubmit = () => {
    if (!question.trim()) return;
    if (mode === 'kp') {
      const num = parseInt(horaryNumber);
      if (!num || num < 1 || num > 249) return;
      const arudha = parseInt(arudhaNumber);
      onCalculate({ question, mode: 'kp', horaryNumber: num, questionCategory, kpQuestionType,
        arudhaNumber: arudha >= 1 && arudha <= 108 ? arudha : undefined });
    } else {
      if (!allOptionsFilled) return;
      const filledOptions = options.map((o, i) => o.trim() || `${t('optionPlaceholder')} ${i + 1}`);
      onCalculate({ question, options: filledOptions, optionsCount: filledOptions.length, mode: 'ank' });
    }
  };

  const isSubmitDisabled = isLoading || !question.trim() ||
    (mode === 'ank' && !allOptionsFilled) ||
    (mode === 'kp' && (!horaryNumber || parseInt(horaryNumber) < 1 || parseInt(horaryNumber) > 249 || !questionCategory));

  return (
    <div className="card-glass p-6 space-y-5">
      {/* Mode Toggle */}
      <div className="flex rounded-lg overflow-hidden border border-white/10">
        <button
          onClick={() => handleModeChange('ank')}
          className={`flex-1 py-2.5 text-sm font-medium transition-all cursor-pointer ${
            mode === 'ank'
              ? 'bg-gold/20 text-gold border-r border-gold/30'
              : 'bg-white/5 text-white/50 border-r border-white/10 hover:bg-white/10'
          }`}
        >
          {tr(lang, 'Ank Shastra', 'अंक शास्त्र', 'अंक शास्त्र')}
        </button>
        <button
          onClick={() => handleModeChange('kp')}
          className={`flex-1 py-2.5 text-sm font-medium transition-all cursor-pointer ${
            mode === 'kp'
              ? 'bg-purple-500/20 text-purple-300 border-l border-purple-500/30'
              : 'bg-white/5 text-white/50 border-l border-white/10 hover:bg-white/10'
          }`}
        >
          {tr(lang, 'KP Horary', 'केपी होरारी', 'केपी होरारी')}
        </button>
      </div>

      {/* Question Input */}
      <div>
        <label className="block text-gold text-sm font-medium mb-2">{t('questionLabel')}</label>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t('questionPlaceholder')}
          className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white placeholder-white/30 focus:border-gold/50 focus:outline-none resize-none"
          rows={2}
        />
      </div>

      {/* KP Mode: Horary Number + Category */}
      {mode === 'kp' && (
        <>
          <div>
            <label className="flex items-center gap-2 text-purple-300 text-sm font-medium mb-2">
              {tr(lang, 'Horary Number (1-249)', 'होरारी क्रमांक (1-249)', 'होरारी संख्या (1-249)')}
              <span className="relative group cursor-help">
                <span className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-purple-400/50 text-purple-300 text-[10px] leading-none select-none">?</span>
                <div className="absolute left-0 top-6 z-50 hidden group-hover:block w-80 bg-[#1a1025] border border-purple-500/30 rounded-xl shadow-2xl p-4 text-xs text-white/80 leading-relaxed">
                  <div className="text-purple-300 font-semibold mb-2">
                    {tr(lang, 'When to Ask a Question?', 'प्रश्न कधी विचारावा?', 'प्रश्न कब पूछें?')}
                  </div>
                  <div className="space-y-2">
                    <p><span className="text-purple-200 font-medium">{tr(lang, 'KP System:', 'KP पद्धती:', 'KP पद्धति:')}</span>{' '}{tr(lang, 'No restrictions on time of day, day of week, or lunar phase. Truth reveals itself through the Ruling Planets at the moment of judgment.', 'दिवसाची वेळ, वार किंवा तिथी यांचे कोणतेही बंधन नाही. न्यायाधीशाच्या वेळेत सत्य प्रकट होते.', 'दिन का समय, वार या तिथि का कोई बंधन नहीं है। निर्णय के क्षण में शासक ग्रहों द्वारा सत्य स्वयं प्रकट होता है।')}</p>
                    <p><span className="text-purple-200 font-medium">{tr(lang, 'Traditional rules (classic texts):', 'परंपरागत नियम (ज्योतिष ग्रंथ):', 'पारंपरिक नियम (ज्योतिष ग्रंथ):')}</span></p>
                    <ul className="list-disc pl-3 space-y-1 text-white/60">
                      <li>{tr(lang, 'Morning preferred; avoid afternoon, twilight & night', 'सकाळची वेळ उत्तम; दुपार, संध्याकाळ, रात्र टाळावी', 'सुबह का समय उत्तम; दोपहर, संध्या और रात से बचें')}</li>
                      <li>{tr(lang, 'Face east or north when asking', 'पूर्व किंवा उत्तर दिशेकडे तोंड करून विचारावे', 'पूर्व या उत्तर दिशा की ओर मुख करके पूछें')}</li>
                      <li>{tr(lang, 'Avoid asking in graveyards, hospitals, slaughterhouses', 'स्मशानभूमी, रुग्णालय, कत्तलखाना यांसारख्या ठिकाणी विचारणे टाळा', 'श्मशान, अस्पताल, कसाईखाने जैसी जगहों पर पूछने से बचें')}</li>
                      <li>{tr(lang, 'No restriction on day of week, tithi, or lunar phase', 'वारावर कोणतेही बंधन नाही; तिथी किंवा चंद्र कलेवर बंधन नाही', 'वार पर कोई बंधन नहीं; तिथि या चंद्र कला पर भी बंधन नहीं')}</li>
                    </ul>
                    <p><span className="text-purple-200 font-medium">{tr(lang, 'Querist sincerity:', 'जातकाची प्रामाणिकता:', 'जातक की ईमानदारी:')}</span>{' '}{tr(lang, 'Only a sincere question yields a true answer. The Ruling Planets reveal authenticity automatically.', 'प्रश्न मनापासून असेल तरच उत्तर खरे निघते. ग्रह स्वतःच खरे-खोटे दाखवतात.', 'सच्चे मन से पूछे गए प्रश्न का ही उत्तर सही होता है। शासक ग्रह स्वयं सच-झूठ प्रकट कर देते हैं।')}</p>
                    <p><span className="text-purple-200 font-medium">{tr(lang, 'One hard rule:', 'महत्त्वाचा नियम:', 'एक सख्त नियम:')}</span>{' '}{tr(lang, 'KP states: if the querist gives a number above 249, the matter will not materialise.', '249 पेक्षा जास्त क्रमांक दिल्यास इच्छा पूर्ण होणार नाही असे KP म्हणतात.', 'KP के अनुसार: यदि जातक 249 से अधिक संख्या बताए, तो कार्य पूरा नहीं होगा।')}</p>
                  </div>
                  <div className="mt-2 pt-2 border-t border-white/10 text-white/30 text-[10px]">
                    {tr(lang, 'Source: KP Reader VI — Horary Astrology (K.S. Krishnamurti)', 'स्रोत: KP Reader VI — होरारी ज्योतिष (के.एस. कृष्णमूर्ती)', 'स्रोत: KP Reader VI — होरारी ज्योतिष (के.एस. कृष्णमूर्ति)')}
                  </div>
                </div>
              </span>
            </label>
            <div className="flex gap-3 items-center">
              <input
                type="number"
                min="1"
                max="249"
                value={horaryNumber}
                onChange={(e) => setHoraryNumber(e.target.value)}
                placeholder="1-249"
                className="w-32 bg-white/5 border border-purple-500/30 rounded-lg p-3 text-white text-center text-lg font-bold placeholder-white/30 focus:border-purple-400/60 focus:outline-none"
              />
              <div className="text-white/40 text-xs leading-tight">
                {tr(lang,
                  'Ask the querist to think of any number between 1 and 249',
                  'जातकाला 1 ते 249 मधील कोणताही क्रमांक सांगायला सांगा',
                  'जातक से 1 से 249 के बीच कोई भी संख्या सोचने को कहें')}
              </div>
            </div>
            <div className="flex gap-3 items-center mt-3">
              <input
                type="number"
                min="1"
                max="108"
                value={arudhaNumber}
                onChange={(e) => setArudhaNumber(e.target.value)}
                placeholder="1-108"
                aria-label={tr(lang, 'Second number, 1 to 108 (optional)', 'दुसरा क्रमांक, 1 ते 108 (ऐच्छिक)', 'दूसरी संख्या, 1 से 108 (वैकल्पिक)')}
                className="w-32 bg-white/5 border border-white/15 rounded-lg p-3 text-white text-center text-lg font-bold placeholder-white/30 focus:border-purple-400/60 focus:outline-none"
              />
              <div className="text-white/40 text-xs leading-tight">
                {tr(lang,
                  'Optional: a second number, 1 to 108, for the Arudha method',
                  'ऐच्छिक: आरूढ पद्धतीसाठी 1 ते 108 मधील दुसरा क्रमांक',
                  'वैकल्पिक: आरूढ़ पद्धति के लिए 1 से 108 के बीच दूसरी संख्या')}
              </div>
            </div>
          </div>
          {/* Question Type toggle */}
          <div>
            <label className="block text-purple-300 text-sm font-medium mb-2">
              {tr(lang, 'Question Type', 'प्रश्नाचा प्रकार', 'प्रश्न का प्रकार')}
            </label>
            <div className="flex rounded-lg overflow-hidden border border-purple-500/20">
              <button
                onClick={() => setKpQuestionType('yesno')}
                className={`flex-1 py-2 text-xs font-medium transition-all cursor-pointer ${
                  kpQuestionType === 'yesno'
                    ? 'bg-purple-500/20 text-purple-300 border-r border-purple-500/30'
                    : 'bg-white/5 text-white/40 border-r border-white/10 hover:bg-white/10'
                }`}
              >
                {tr(lang, 'Will it happen?', 'हे होईल का?', 'क्या यह होगा?')}
              </button>
              <button
                onClick={() => setKpQuestionType('timing')}
                className={`flex-1 py-2 text-xs font-medium transition-all cursor-pointer ${
                  kpQuestionType === 'timing'
                    ? 'bg-indigo-500/20 text-indigo-300 border-l border-indigo-500/30'
                    : 'bg-white/5 text-white/40 border-l border-white/10 hover:bg-white/10'
                }`}
              >
                {tr(lang, 'When will it happen?', 'हे कधी होईल?', 'यह कब होगा?')}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-purple-300 text-sm font-medium mb-2">
              {tr(lang, 'Question Category', 'प्रश्न विषय', 'प्रश्न विषय')}
              <span className="text-red-400 ml-1">*</span>
            </label>
            <select
              value={questionCategory}
              onChange={(e) => { setQuestionCategory(e.target.value); setAutoDetected(false); }}
              className={`w-full bg-white/5 border rounded-lg p-3 text-white focus:border-purple-400/60 focus:outline-none appearance-none cursor-pointer ${
                !questionCategory ? 'border-red-400/50' : 'border-purple-500/30'
              }`}
            >
              <option value="" disabled className="bg-gray-900 text-white/50">
                {tr(lang, '-- Select Category --', '-- प्रश्न प्रकार निवडा --', '-- प्रश्न का प्रकार चुनें --')}
              </option>
              {QUESTION_CATEGORY_GROUPS.map((g) => (
                <optgroup key={g.group.en} label={loc(lang, g.group)} className="bg-gray-900 text-white">
                  {g.items.map((cat) => (
                    <option key={cat.key} value={cat.key} className="bg-gray-900 text-white">
                      {`${loc(lang, cat)} (${loc(lang, cat.hint)})`}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {autoDetected && questionCategory && (
              <p className="text-red-400 text-xs mt-1 flex items-start gap-1.5">
                <Ico d={IC.alert} className="mt-0.5" />
                {tr(lang,
                  'Category auto-detected. Please verify correct category.',
                  'प्रश्न प्रकार स्वयं ओळखला. कृपया योग्य प्रकार तपासा.',
                  'प्रश्न का प्रकार स्वतः पहचाना गया। कृपया सही प्रकार जांच लें।')}
              </p>
            )}
            {!questionCategory && question.trim() && (
              <p className="text-red-400/70 text-xs mt-1">
                {tr(lang, 'Please select a question category', 'कृपया प्रश्न प्रकार निवडा', 'कृपया प्रश्न का प्रकार चुनें')}
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowCategoryHelp(!showCategoryHelp)}
              aria-expanded={showCategoryHelp}
              className="mt-2 inline-flex items-center gap-1.5 py-1 text-xs text-white/40 hover:text-white/70 bg-transparent border-none cursor-pointer transition-colors"
            >
              <Ico d={IC.help} />
              {tr(lang, 'How to choose category?', 'प्रकार कसा निवडावा?', 'प्रकार कैसे चुनें?')}
              <Ico d={IC.chevron} size={12} className={`transition-transform ${showCategoryHelp ? 'rotate-90' : ''}`} />
            </button>
            {showCategoryHelp && (
              <div className="mt-2 text-xs text-white/60 bg-white/5 border border-white/10 rounded-lg p-3 space-y-2">
                <p className="text-purple-300 font-medium">
                  {tr(lang,
                    'KP Horary always analyzes from YOUR perspective as the querist.',
                    'KP होरारी नेहमी प्रश्नकर्त्याच्या दृष्टिकोनातून विश्लेषण करते.',
                    'KP होरारी हमेशा प्रश्नकर्ता के रूप में आपके दृष्टिकोण से विश्लेषण करती है।')}
                </p>
                <div>
                  <p className="text-white/50 mb-1">{tr(lang, 'For abstract/world events, frame as personal impact:', 'अमूर्त/जागतिक प्रश्नांसाठी, वैयक्तिक प्रभाव म्हणून विचारा:', 'अमूर्त/वैश्विक घटनाओं के लिए, व्यक्तिगत प्रभाव के रूप में पूछें:')}</p>
                  <div className="pl-2 space-y-0.5">
                    <p className="text-red-400/70"><Ico d={IC.x} size={12} className="mr-1" />{tr(lang, '"Will there be war?"', '"युद्ध होईल का?"', '"क्या युद्ध होगा?"')}</p>
                    <p className="text-green-400/70"><Ico d={IC.check} size={12} className="mr-1" />{tr(lang, '"Will the war affect my safety?" → Travel Safety', '"युद्धामुळे माझ्या सुरक्षिततेवर परिणाम होईल?" → प्रवास सुरक्षा', '"क्या युद्ध से मेरी सुरक्षा पर असर पड़ेगा?" → यात्रा सुरक्षा')}</p>
                    <p className="text-green-400/70"><Ico d={IC.check} size={12} className="mr-1" />{tr(lang, '"Will the war impact my business?" → Business', '"युद्धामुळे माझ्या व्यवसायावर परिणाम होईल?" → व्यवसाय', '"क्या युद्ध से मेरे व्यापार पर असर पड़ेगा?" → व्यापार')}</p>
                    <p className="text-green-400/70"><Ico d={IC.check} size={12} className="mr-1" />{tr(lang, '"Will my son in the army be safe?" → Health', '"सैन्यातील माझा मुलगा सुरक्षित आहे?" → आरोग्य', '"क्या सेना में मेरा बेटा सुरक्षित रहेगा?" → स्वास्थ्य')}</p>
                  </div>
                </div>
                <p className="text-white/40 border-t border-white/10 pt-2">
                  {tr(lang,
                    'If no category fits → select "General" (house 11 = fulfillment of desires)',
                    'कोणताही प्रकार जुळत नसल्यास → "सामान्य" निवडा (गृह ११ = इच्छापूर्ती)',
                    'कोई प्रकार मेल न खाए तो → "सामान्य" चुनें (भाव 11 = इच्छापूर्ति)')}
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Ank Mode: Question Type + Options */}
      {mode === 'ank' && (
        <>
          <div>
            <label className="block text-gold text-sm font-medium mb-2">{t('questionType')}</label>
            <div className="flex gap-3">
              <button
                onClick={() => handleTypeChange('yesno')}
                className={`px-4 py-2 rounded-lg text-sm transition-all cursor-pointer ${
                  questionType === 'yesno'
                    ? 'bg-gold/20 border-gold text-gold border'
                    : 'bg-white/5 border-white/10 text-white/60 border hover:bg-white/10'
                }`}
              >
                {t('yesNo')}
              </button>
              <button
                onClick={() => handleTypeChange('multi')}
                className={`px-4 py-2 rounded-lg text-sm transition-all cursor-pointer ${
                  questionType === 'multi'
                    ? 'bg-gold/20 border-gold text-gold border'
                    : 'bg-white/5 border-white/10 text-white/60 border hover:bg-white/10'
                }`}
              >
                {t('multipleChoice')}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-gold text-sm font-medium mb-2">
              {t('optionsLabel')} ({options.length})
              {questionType === 'multi' && !allOptionsFilled && (
                <span className="ml-2 text-saffron/70 text-xs font-normal">
                  {tr(lang, '— fill all options', '— सर्व पर्याय भरा', '— सभी विकल्प भरें')}
                </span>
              )}
            </label>
            <div className="space-y-2">
              {options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    opt.trim()
                      ? 'bg-gold/20 text-gold border border-gold/30'
                      : 'bg-white/5 text-white/30 border border-white/10'
                  }`}>{i + 1}</span>
                  <input
                    value={opt}
                    onChange={(e) => updateOption(i, e.target.value)}
                    placeholder={
                      questionType === 'yesno'
                        ? (i === 0 ? tr(lang, 'Yes', 'हो', 'हाँ') : tr(lang, 'No', 'नाही', 'नहीं'))
                        : `${t('optionPlaceholder')} ${i + 1} — ${tr(lang, 'enter name', 'नाव लिहा', 'नाम लिखें')}`
                    }
                    disabled={questionType === 'yesno'}
                    className={`flex-1 border rounded-lg px-3 py-2 text-white placeholder-white/30 focus:border-gold/50 focus:outline-none text-sm transition-all ${
                      questionType === 'yesno'
                        ? 'bg-white/3 border-white/5 opacity-70'
                        : opt.trim() ? 'bg-white/8 border-gold/30' : 'bg-white/5 border-white/10'
                    }`}
                  />
                  {questionType === 'multi' && options.length > 2 && (
                    <button
                      onClick={() => removeOption(i)}
                      className="flex-shrink-0 w-7 h-7 rounded-full bg-red-400/10 text-red-400/50 hover:text-red-400 hover:bg-red-400/20 flex items-center justify-center text-xs cursor-pointer transition-all"
                      title={t('removeOption')}
                    ><Ico d={IC.x} size={12} /></button>
                  )}
                </div>
              ))}
            </div>
            {questionType === 'multi' && options.length < 12 && (
              <button
                onClick={addOption}
                className="mt-3 w-full py-2 rounded-lg border border-dashed border-gold/20 text-gold/50 hover:text-gold hover:border-gold/40 text-sm cursor-pointer transition-all"
              >{t('addOption')}</button>
            )}
          </div>
        </>
      )}

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={isSubmitDisabled}
        className={`w-full py-3 rounded-lg font-bold text-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer pulse-glow ${
          mode === 'kp'
            ? 'bg-gradient-to-r from-purple-500/80 to-indigo-500/80 text-white hover:from-purple-500 hover:to-indigo-500'
            : 'bg-gradient-to-r from-gold/80 to-saffron/80 text-black hover:from-gold hover:to-saffron'
        }`}
      >
        {isLoading
          ? t('calculating')
          : mode === 'kp'
            ? tr(lang, 'Show KP Analysis', 'केपी विश्लेषण दाखवा', 'केपी विश्लेषण दिखाएं')
            : t('showKundali')}
      </button>
    </div>
  );
}
