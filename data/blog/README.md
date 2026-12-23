# Notes on AI leadership

Six posts, each in English and Hebrew. Every post covers a decision an AI Lead needs to make. The sales, support, review-queue, refund-button and parent-link scenarios are hypothetical and the text says so. The statements about TinyTap, GoEddy and Workbook come from `data/cv.json`.

| Topic | English | Hebrew |
| --- | --- | --- |
| [Executive mandate, staffing and priorities](ai-lead-mandate.json) | [What authority does an AI Lead actually need?](http://localhost:3000/en/notes/ai-lead-mandate) | [איזו סמכות צריך מי שמוביל את ה־AI בחברה?](http://localhost:3000/he/notes/ai-lead-mandate) |
| [Team structure and workflow adoption](who-builds-the-agents.json) | [Should every department build its own AI agents?](http://localhost:3000/en/notes/who-builds-the-agents) | [האם כל מחלקה צריכה לבנות לעצמה סוכני AI?](http://localhost:3000/he/notes/who-builds-the-agents) |
| [Agent development life cycle (ADLC)](agent-approvals.json) | [When can an AI agent act without approval?](http://localhost:3000/en/notes/agent-approvals) | [מתי אפשר לתת לסוכן AI לפעול בלי אישור?](http://localhost:3000/he/notes/agent-approvals) |
| [Software factories and AI-assisted SDLC](software-factory.json) | [How many coding agents can one engineering team keep up with?](http://localhost:3000/en/notes/software-factory) | [עם כמה סוכני קוד צוות פיתוח אחד יכול לעבוד?](http://localhost:3000/he/notes/software-factory) |
| [Resistance from senior developers](thirty-second-button.json) | [What do you do when 20 years of experience becomes a 30-second button?](http://localhost:3000/en/notes/thirty-second-button) | [מה עושים כש־20 שנות ניסיון הופכות לכפתור של 30 שניות?](http://localhost:3000/he/notes/thirty-second-button) |
| [Reorganising work around AI](everyone-has-ai.json) | [Everyone has AI now. Why does a feature still take three weeks?](http://localhost:3000/en/notes/everyone-has-ai) | [לכולם כבר יש AI. למה פיצ׳ר עדיין לוקח שלושה שבועות?](http://localhost:3000/he/notes/everyone-has-ai) |

Run `pnpm dev` to use the links. A post appears on the public Notes page when `published` is `true`. Set it to `false` to turn a post back into a draft that only the development server can open.

A published post needs a `date` in `YYYY-MM-DD` format and a numeric `readTime` in minutes. Anyone with repository access can read these files, so keep confidential material elsewhere.
