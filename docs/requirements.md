# What Project J must do

These are the current product decisions. Where an older document differs, this one wins.

## Who it is for

India first. Three groups of people:

1. **Students and freshers** looking for a first job or internship.
2. **People on a career break** who worked before and are not working now.
3. **People working now** who want a better job.

## The journey

Questions, then resume, then a score, then login, then jobs.

1. The person picks their group and answers questions.
2. They add a resume.
3. They see a profile score out of 100, based on the resume and answers, with what to fix first.
4. They log in with a mobile number and an SMS code. The score comes before login.
5. They get their jobs, based on their plan.

## What we need from the customer

Each question must be relevant, and must depend on the earlier answers. Nobody sees all of these.

| Topic | What we ask | Who is asked |
|---|---|---|
| Job wanted | Up to 3 job titles, full-time, internship or contract | Everyone |
| Situation | Studying, finished studying, working, or not working now | Everyone |
| Experience | Total years, and how much was in the job they want | People who have worked |
| Joining date | Notice period, or when they can start | Working people; others if a job needs someone soon |
| Current company | So that we never apply there | Working people, optional |
| Career break | How long since the last job | People not working now |
| Education | Qualification, and "Something else" with a text box. Subject, pass-out year and 60% rule only if a job needs them | Everyone |
| Backlogs | Any active backlogs | Students and freshers, if a job needs it |
| Work done so far | Internship, project, course, part-time work | Students and freshers |
| Place | Office, some days at home or fully remote, and up to 5 cities | Everyone; cities only if not fully remote |
| Pay | Current or last CTC (optional), and the lowest pay or stipend they would accept | Based on group and job type |
| Work conditions | Shifts, six-day week, travel, two-wheeler, bond, laptop, languages, spoken English | Only if a matching job needs it |
| Skills | Skills they really have | Everyone |
| Proud result | One thing they did, with a number | Everyone, optional |
| Preferences | What matters most if two jobs fit equally | When more than one job fits |
| Search so far | Jobs applied to in 30 days, HR calls, and where it usually stops | Everyone; later parts depend on the answer |
| Resume | PDF or Word file | Everyone, can be added later |
| Anything else | A free text box. Important, because more detail means better jobs | Everyone, last question |

The exact wording and rules are in `site/onboarding.js`.

## The three plans

**Free (₹0).** 5 jobs every week, on the site and by email. The person applies on their own.

**Assist (₹499 a month, to test).** We find 30 to 40 jobs a week. The person says yes or no to each one. Only after a yes do we change the resume for that job and apply.

**Autopilot (₹2,499 a month, to test).** We change the resume and apply directly, without asking yes or no. The person only answers one question: "Did you receive any HR call?"

### Which plan to recommend

- **Students and freshers:** do not recommend Autopilot. They may be applying on their own too, so they need to know where we apply.
- **People working now:** Autopilot is a good fit, because they are not actively applying themselves.
- **People on a career break:** not decided yet.

The same person must not end up applying to the same job twice, once alone and once through us, from the same email. The list of where we applied must be easy to see.

*Not built in the prototype yet: the recommendation by group, and a check for jobs the person already applied to alone.*

## The dashboard

- **Jobs:** this week's jobs, based on the plan.
- **Applied:** every application and its stage.
- **HR calls:** log a call and prepare for it.
- **My score:** the resume check and what to improve.
- **Email:** where weekly jobs are sent.

## Rules

- No promise of a job or an HR call anywhere.
- Login is by phone and SMS code only. Email is used only to send jobs.
- Never send people to WhatsApp to finish a step.
- A resume may only reword true facts. It never invents experience.
- Simple English, short text, and every button must lead somewhere.
- Every new session starts from the first question.

## Later

- Pharma jobs.
- Real job listings, resume reading by AI, email sending and payment. All of these are samples or missing in the prototype.
