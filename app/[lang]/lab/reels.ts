// Project periods supplied by Alex. A video's upload date can be years
// later. Keep the channel snapshot local so browsing loads no embeds.
type Tape = { id: string; title: string; he: string; time: string; mark?: string; youtubeOnly?: boolean };

type Section = { label: string; he?: string; color: string; tapes: Tape[] };

export const periods: Section[] = [
  { label: "2005", color: "#692bc1", tapes: [
    { id: "0GPpTL6USac", title: "Brand & Web Promotion Reel", he: "קידום ומיתוג עסקים ברשת", time: "0:13" },
  ] },
  { label: "2009–2011", color: "#be4a0b", tapes: [
    { id: "uSia0JrfraI", title: "HLC Video Intro", he: "פתיח וידאו לחברת HLC", time: "0:31", mark: "hlc" },
    { id: "oT1neyw8R9E", title: "Limor Ben Yosef Studio", he: "סטודיו לימור בן יוסף", time: "1:43" },
    { id: "W6xg-i9XJs8", title: "Bonei Construction", he: "בוני בניין ופיתוח בע״מ", time: "2:29" },
    { id: "wipUGauEX3M", title: "Einav De-Levi · Interiors", he: "עינב דה־לוי · עיצוב פנים", time: "2:14" },
    { id: "wh3THt-2Coo", title: "Raygler Group", he: "רייגלר גרופ", time: "3:35" },
    { id: "QdDV2CBHVTw", title: "SirTermi · Import & Marketing", he: "טרזן ייבוא ושיווק", time: "3:50" },
  ] },
  { label: "2011–2012", color: "#04756d", tapes: [
    { id: "U-LQFqWmjug", title: "Aqua Depot", he: "אקווה דיפו", time: "3:39" },
    { id: "YAUNllfdsOE", title: "Coral Island", he: "קורל איילנד", time: "4:17" },
    { id: "Lu4pw46KLSU", title: "Aviad Dog Training", he: "אביעד אילוף כלבים", time: "2:40" },
    { id: "MPNfgXnobhU", title: "Sterile Maintenance", he: "סטרילי אחזקות", time: "1:45" },
    { id: "vBsn0DtCOuk", title: "Perek B · Secondhand", he: "פרק ב׳ · יד שנייה", time: "1:50" },
    { id: "b3A-9rJvohk", title: "Infinity Music", he: "אינפיניטי · אין סוף מוסיקה", time: "3:23" },
  ] },
  { label: "2014–2015", color: "#1953bd", tapes: [
    { id: "_y8X4fxyNC8", title: "Initial Rewards", he: "אתר הגרלות לחברת Initial Rewards", time: "1:36", mark: "initial-rewards" },
    { id: "GIxEaI8Vgbk", title: "Middlesex University", he: "חנות לאוניברסיטת מידלסקס", time: "3:00" },
    { id: "5mkK9S9obuk", title: "Mansion", he: "קופונים ללקוחות Mansion", time: "1:24" },
    { id: "jyv0ZHjR31I", title: "GameSparks", he: "חנות מוצרי קידום · GameSparks", time: "2:09" },
    { id: "9TQqweARp8g", title: "Gala Bingo", he: "קופונים ללקוחות Gala Bingo", time: "1:45" },
    { id: "ne-lO6IIDHs", title: "GiocoDigitale", he: "חנות מוצרי קידום · GiocoDigitale", time: "1:22" },
    { id: "RttNEmmCtT8", title: "Virgin Casino", he: "קופונים ללקוחות Virgin Casino", time: "0:56" },
    { id: "7JxfEtMZu7Y", title: "Mecca Bingo", he: "חנות למוצרי קידום · Mecca Bingo", time: "2:13" },
  ] },
  { label: "2016", color: "#ac2458", tapes: [
    { id: "3BSMM0GWJoE", title: "GMS", he: "אתר חברת GMS", time: "2:24" },
  ] },
];

// Public videos from youtube.com/@Bikoreshet, grouped by programme.
// Some titles play on YouTube but report unavailable in the embedded player.
const programmes: Section[] = [
  { label: "News", he: "חדשות", color: "#6627b1", tapes: [
    { id: "ga4jgnYXZ1U", title: "Bikoreshet News · Pilot", he: "חדשות ביקורשת · פיילוט", time: "6:58" },
    { id: "jV_21ViWx1A", title: "Foldable phones & robot bees", he: "טלפונים מתקפלים ודבורים חשמליות", time: "6:46" },
    { id: "tgPPfXiCwco", youtubeOnly: true, title: "Pokémon & autonomous flight", he: "פוקימון ומסוק אוטונומי", time: "7:15" },
    { id: "ihEXknbvMzQ", title: "Mobile World Congress", he: "תערוכת המובייל בברצלונה", time: "9:59" },
    { id: "GGcdBW9eiIw", title: "Game In Festival", he: "פסטיבל גיים אין", time: "2:53" },
  ] },
  { label: "Gear", he: "גאדג׳טים", color: "#006d60", tapes: [
    { id: "mOElv3Igu9U", title: "Insta360 Air · Unboxing", he: "סקירת מצלמת Insta360 Air", time: "5:15" },
    { id: "KAbegHoVmMQ", title: "DJI Osmo Mobile", he: "מייצב Osmo Mobile", time: "16:24" },
    { id: "S_8YEoAXCpw", title: "Samsara smart suitcase", he: "המזוודה החכמה של סמסרה", time: "2:28" },
    { id: "4BjEpAzbf4c", title: "SuperScreen", he: "מסך חיצוני לסמארטפון", time: "2:35" },
    { id: "YViDqPB2STM", title: "IKEA on steroids", he: "איקאה על סטרואידים", time: "2:26" },
    { id: "CUAiFkBwNIk", title: "Yi security cameras", he: "מצלמות אבטחה של Yi", time: "12:38" },
    { id: "AAmhPvNqQlM", title: "Scollar Mini smart collar", he: "קולר חכם לחיות מחמד", time: "2:40" },
    { id: "JV5kKCTIpzg", title: "Tronsmart Ara X5 Plus", he: "סטרימר עם כוחות על", time: "11:32" },
    { id: "mvENNzlq7-k", title: "Insulog", he: "אינסולוג", time: "1:06" },
  ] },
  { label: "Guides", he: "מדריכים", color: "#ae4211", tapes: [
    { id: "UcMdmfTkyaE", title: "What is VR?", he: "מה זה מציאות מדומה?", time: "6:48" },
    { id: "dOPRf8X80M8", title: "Kodi · Android & Linux", he: "קודי לאנדרואיד ולינוקס", time: "9:22" },
    { id: "MHGGn0MSOsc", title: "Kodi · Windows", he: "קודי לווינדוס", time: "16:21" },
    { id: "k4WUjFEL_xU", title: "Kodi · Clean install", he: "התקנה נקייה של קודי", time: "18:58" },
    { id: "9_o0PMrQPnA", title: "Kodi · Manual setup", he: "התקנה ידנית של קודי", time: "46:35" },
  ] },
  { label: "Fortnite", he: "פורטנייט", color: "#2c51af", tapes: [
    { id: "Bo8zp41zoDs", youtubeOnly: true, title: "Marshmello · Festivus", he: "ההופעה של מרשמלו", time: "10:22" },
    { id: "BkIHE0E9VU4", title: "The Ice King arrives", he: "מלך הקרח מגיע", time: "2:25" },
    { id: "Ir56RVtqhD8", youtubeOnly: true, title: "J Balvin · Afterlife Party", he: "ההופעה של ג׳יי באלווין", time: "39:02" },
    { id: "jyicF3gDgnA", youtubeOnly: true, title: "Galactus · Devourer of Worlds", he: "גלקטוס זולל העולמות", time: "13:04" },
    { id: "TWz1-Y3ctjs", youtubeOnly: true, title: "Ariana Grande · Rift Tour", he: "מופע אריאנה גרנדה", time: "15:58" },
    { id: "b-Y0cBm3VfI", title: "The End · Chapter 2", he: "הסוף · פרק 2", time: "14:29" },
    { id: "ln3nn1_ME7c", title: "Collision", he: "אירוע סוף העונה", time: "22:35" },
  ] },
  { label: "Extras", he: "עוד", color: "#9a2358", tapes: [
    { id: "YIZWLtkTvhA", title: "Cuphead gameplay", he: "מתחילים לשחק קאפהד", time: "19:06" },
    { id: "w7TBYDLQZu0", title: "Magisto picnic in 360°", he: "פיקניק במג׳יסטו ב־360 מעלות", time: "2:29" },
    { id: "rZcitI9XxiY", title: "360° Happy Hour at Magisto", he: "הפי האוור במג׳יסטו ב־360 מעלות", time: "2:12" },
    { id: "Z3ZPvglEGW0", title: "Everyone loves selfies", he: "כולם אוהבים סלפיז", time: "1:46" },
    { id: "Wi6xcA3TVU4", title: "Today is Thursday", he: "היום יום חמישי", time: "1:15" },
    { id: "E-EsVOlgKUk", title: "Inside Umbrella Corp.", he: "איך פרצנו לתאגיד אמברלה?", time: "1:08" },
    { id: "eip-4G45oiI", title: "Bikoreshet · Channel intro", he: "פתיח לערוץ ביקורשת", time: "0:08" },
  ] },
];

function catalogue(sections: Section[]) {
  return sections.flatMap(({ label, he, color, tapes }, stop) =>
    tapes.map(tape => ({ ...tape, period: label, periodHe: he ?? label, color, stop }))
  );
}

export const projects = catalogue(periods);
export const broadcasts = catalogue(programmes);
export const reels = [...projects, ...broadcasts];

export function channelFor(index: number) {
  const second = index >= projects.length;
  return {
    second,
    offset: second ? projects.length : 0,
    tapes: second ? broadcasts : projects,
    sections: second ? programmes : periods,
    url: second ? "https://www.youtube.com/@Bikoreshet" : "https://www.youtube.com/@Acedzn/videos",
  };
}

// The VCR buttons, keyboard and on-screen controls wrap within a channel.
export function stepTape(index: number, step: number) {
  const { tapes, offset } = channelFor(index);
  return offset + (index - offset + step + tapes.length) % tapes.length;
}
