/**
 * Short interface strings (buttons, labels, aria text) that are not page content.
 * Page content lives in src/content/. Georgian (`ka`) is the source; English is in ./en.ts and must have
 * the same keys (the type check fails if one is missing). See docs/I18N.md.
 */
import { en } from './en';

const georgian = {
  ka: {
    skipToContent: 'მთავარ შინაარსზე გადასვლა',
    menu: 'მენიუ',
    closeMenu: 'მენიუს დახურვა',
    bookMeeting: 'დაგვიკავშირდი',
    sheetTitle: 'როდის გესაუბროთ?',
    sheetNote: 'დაახლოებით 1 საათი, ვიდეოზარი ან სკოლაში. უფასოა.',
    close: 'დახურვა',
    call: 'დარეკვა',
    contact: 'კონტაქტი',
    pages: 'გვერდები',
    social: 'სოციალური',
    privacyLink: 'ფოტოების და მონაცემების წესი',
    nextExhibition: 'შემდეგი გამოფენა',
    inDays: (n: number) => `${n} დღეში`,
    days: (n: number) => `${n} დღე`,
    childAge: 'მოსწავლის ასაკი',
    yourAnswer: 'თქვენი პასუხი',
    yourAnswerSuffix: ' (თქვენი პასუხი)',
    kidsConcluded: 'რა დაასკვნეს ბავშვებმა',
    weeklyQuestion: (n: number) => `კვირის კითხვა №${n} · ამ კვირას დილის წრეზე`,
    previousQuestions: (n: number) => `წინა ${n} კითხვა და ბავშვების დასკვნები →`,
    portfolioSample: 'პორტფოლიოს ნიმუში',
    goalThisWeek: 'მიზანი ამ კვირაში:',
    quiz: {
      meta: '9 კითხვა · 2 წუთი',
      back: 'წინა კითხვა',
      progress: 'პროგრესი',
      restart: 'თავიდან დაწყება',
      copyLink: 'ბმულის კოპირება',
      copied: '✓ ბმული დაკოპირდა',
      copiedMessenger: '✓ ბმული დაკოპირდა — ჩასვით Messenger-ში',
      noJs: 'ტესტის შესავსებად ბრაუზერში JavaScript უნდა იყოს ჩართული.',
      storyMaking: 'სურათი მზადდება…',
    },
    playVideo: 'ვიდეოს ჩართვა',
    videoSoon: 'ვიდეო მალე დაემატება',
    prev: 'წინა',
    next: 'შემდეგი',
    prevPhoto: 'წინა ფოტო',
    nextPhoto: 'შემდეგი ფოტო',
    photosOf: (name: string) => `${name}: ფოტოები`,
    form: {
      parentName: 'მშობლის სახელი',
      phone: 'ტელეფონი',
      childAge: 'მოსწავლის ასაკი',
      agePlaceholder: 'აირჩიეთ ასაკი',
      ageSuffix: 'წლის',
      preferredTime: 'როდის გირჩევნიათ ზარი? (არასავალდებულო)',
      submit: 'გაგზავნა',
      sending: 'იგზავნება…',
      success: '✓ მივიღეთ! დაგიკავშირდებით.',
      successCalendly: 'თუ გსურთ, დრო ახლავე აირჩიეთ კალენდარში →',
      error: 'ვერ გაიგზავნა. დაგვირეკეთ ან მოგვწერეთ:',
      required: 'გთხოვთ, შეავსოთ სახელი და ტელეფონი.',
      // If you change this wording, add a new version to migrations (consent_texts) and CONSENT in functions/_lib/store.ts.
      consent: 'ვეთანხმები, რომ სკოლა დამიკავშირდეს ამ ნომერზე.',
    },
    assistant: {
      title: 'ვერ იპოვეთ? ჰკითხეთ',
      badge: 'ასისტენტი',
      intro: 'მე საიტის ასისტენტი ვარ. ვპასუხობ მხოლოდ სკოლის დამტკიცებული კითხვა-პასუხებით. რთულ საკითხებს ადამიანს გადავცემ.',
      placeholder: 'დაწერეთ კითხვა…',
      ask: 'კითხვა',
      source: 'წყარო:',
      handoff: 'ამ თემაზე ადამიანი უკეთ გიპასუხებთ.',
      notFound: 'ამაზე დამტკიცებული პასუხი არ მაქვს. მისწერეთ ადამიანს, ის გიპასუხებთ.',
      human: 'მისწერეთ ადამიანს',
    },
    faq: { all: 'ყველა', topics: 'თემები', count: (n: number, c: number) => `${n} პასუხი, ${c} თემა.`, allQuestions: (n: number) => `ყველა კითხვა (${n}) →` },
    archive: { thisWeek: 'ამ კვირას', answerToo: 'უპასუხე შენც →', seeConclusion: 'ნახე დასკვნა +', conclusion: 'ბავშვების დასკვნა', week: 'კვირა' },
    clubs: { interest: 'ინტერესის მიხედვით', view: 'ხედი', breadcrumb: 'ნავიგაცია', filters: 'ფილტრები' },
    team: { parent: 'მშობელი', guide: 'მეგზური' },
    articles: {
      all: 'ყველა',
      new: 'ახალი სტატია',
      newShort: 'ახალი',
      read: 'წაიკითხე →',
      minutes: (n: number) => `${n} წთ კითხვა`,
      minutesShort: (n: number) => `${n} წთ`,
      search: 'ძებნა სტატიებში',
      searchPlaceholder: 'მოძებნე: ქვესტი, ბაზრობა, ეკრანი…',
      topic: 'თემა',
      topics: 'თემები:',
      author: 'ავტორი',
      sort: 'დალაგება',
      sortNew: 'ახალი',
      sortOld: 'ძველი',
      sortShort: 'მოკლე',
      filter: 'ფილტრი',
      total: (n: number) => `სულ ${n} სტატია`,
      found: (n: number) => `ნაპოვნია ${n} სტატია`,
      clear: 'ფილტრების გასუფთავება',
      clearShort: 'გასუფთავება',
      showN: (n: number) => `ნახე ${n} სტატია`,
      emptyTitle: 'ამ ფილტრით სტატია ჯერ არ გვაქვს.',
      emptyText: 'სცადეთ სხვა თემა ან ავტორი. ან გვკითხეთ პირდაპირ: იქნებ შემდეგი სტატია სწორედ ამაზე დავწეროთ.',
      emptyButton: 'ყველა სტატიის ნახვა',
      more: (n: number) => `მეტის ნახვა (${n})`,
      allLink: 'ყველა სტატია →',
      breadcrumb: 'ნავიგაცია',
      authors: 'ავტორები',
      inThisArticle: 'ამ სტატიაში',
      inThisArticleN: (n: number) => `ამ სტატიაში (${n} ნაწილი)`,
      shortVersion: 'მოკლედ, თუ 30 წამი გაქვთ',
      share: 'გაზიარება',
      shareFacebook: 'გაზიარება Facebook-ზე',
      shareWhatsapp: 'გაგზავნა WhatsApp-ით',
      copyLink: 'ბმულის კოპირება',
      copied: '✓ ბმული დაკოპირდა',
      consentNote: 'ფოტო გამოქვეყნებულია მშობლების თანხმობით',
      helpful: 'სასარგებლო იყო?',
      yes: 'კი',
      no: 'არა',
      thanksYes: 'გმადლობთ! გაუზიარეთ სხვა მშობელსაც, ვისაც ეს საინტერესო იქნება.',
      thanksNo: 'გმადლობთ. რა აკლდა? მოგვწერეთ Messenger-ში და შემდეგ სტატიაში გავითვალისწინებთ.',
      authorLabel: 'ავტორი',
      allBy: (genitive: string, n: number) => `${genitive} ყველა სტატია (${n}) →`,
      prev: '← წინა სტატია',
      next: 'შემდეგი სტატია →',
      related: 'მსგავსი',
      relatedAccent: 'სტატიები',
      articlesWord: 'სტატია',
      minutesTotal: 'წუთი კითხვა სულ',
      atSchool: 'სკოლაში',
      writesAbout: 'წერს თემებზე',
      byAuthor: 'სტატიები',
      otherAuthors: 'სხვა',
      otherAuthorsAccent: 'ავტორები',
      wholeTeam: 'მთელი გუნდი →',
      email: 'თქვენი ელფოსტა',
      subscribe: 'გამოწერა',
      subscribeError: 'ვერ გაიგზავნა. სცადეთ თავიდან.',
      // Same rule as form.consent: a new wording needs a new consent version (newsletter-…).
      subscribeConsent: 'ვეთანხმები, რომ სკოლამ კვირაში ერთხელ მომწეროს ამ მისამართზე. გამოწერის გაუქმება ნებისმიერ დროს შეიძლება.',
      subscribeConsentRequired: 'გთხოვთ, მონიშნოთ თანხმობა.',
      draft: 'DRAFT',
    },
    notFound: { title: 'ეს გვერდი ვერ ვიპოვეთ', text: 'შეიძლება ბმული შეიცვალა. დაბრუნდით მთავარ გვერდზე.', home: 'მთავარი გვერდი' },
    placeholderNote: 'ნიმუშის ტექსტი, დასაზუსტებელია',
    // Added with the English version (2026-12-03)
    homeAria: 'მთავარი გვერდი',
    mainMenu: 'მთავარი მენიუ',
    years: 'წელი',
    /** Language switcher: the link to the OTHER language, written in that language. */
    switchTo: { label: 'English', short: 'EN', aria: 'Switch to English' },
    /** Shown on English pages where a text has no English version yet (the Georgian original is shown). Never shown in Georgian. */
    untranslated: 'ეს ტექსტი ჯერ არ არის თარგმნილი.',
    untranslatedPage: 'ეს გვერდი ჯერ არ არის თარგმნილი.',
    untranslatedShort: 'თარგმნილი არ არის',
  },
} as const;
const ka = georgian.ka;

/** The shape every language must have: the same keys as Georgian, any wording. */
type Strings<T> = {
  -readonly [K in keyof T]: T[K] extends string ? string : T[K] extends (...args: infer A) => string ? (...args: A) => string : Strings<T[K]>;
};
export type UiStrings = Strings<typeof ka>;

/** Languages of the site. Georgian is the default and has no URL prefix (/about); English is under /en (/en/about). */
export const languages = ['ka', 'en'] as const;
export type Lang = (typeof languages)[number];
export const defaultLang: Lang = 'ka';

export const ui: Record<Lang, UiStrings> = { ka, en };
export function t(lang: Lang = defaultLang): UiStrings {
  return ui[lang];
}
