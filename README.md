# Project J

An India-first service that does the job hunt for you. A person answers questions once and adds a resume. We score the profile, find jobs that fit, change the resume for each job and apply.

**This is a front-end prototype.** There is no server, no AI and no real job feed yet, so it uses zero API credits today. Data stays in the browser.

## Run it

```bash
python3 -m http.server 4321 --directory site
```

Open http://127.0.0.1:4321. To log in, type any 10-digit Indian mobile number and any 6 digits.

## The plans

| | Free | Assist | Autopilot |
|---|---|---|---|
| Price a month (to test) | ₹0 | ₹499 | ₹2,499 |
| Jobs a week | 5 | 30 to 40 | Not decided. The demo applies to 5 a day |
| Who decides | User applies on their own | User says yes or no to each job | We apply without asking |
| Resume changed for each job | No | Only after a yes | Yes, for every job |
| Human check before sending | No | Yes | Yes |

## For the API cost estimate

These are the steps where the real product could call Claude. The last column shows what does the job in the prototype.

| Step | How often | Input | Output | Prototype today |
|---|---|---|---|---|
| Read the resume | Once per user, and again if they change it | Resume text, usually 1 to 2 pages | Structured profile and findings | Simple rules, `site/resume.js` |
| Explain the score | Once per user, and after big edits | Profile and findings | Score reasons and fixes | A formula, `site/match.js` |
| Read a job listing | **Once per listing**, shared by all users | Listing text | Skills, pay, city, notice period, other rules | Sample data, `site/jobs-data.js` |
| Match jobs to a person | Weekly for Free, more often for paid | Profile and a shortlist of jobs | Ranked jobs with reasons | Rules, `site/match.js` |
| Change the resume | Assist: once per yes. Autopilot: once per application | Resume, profile and one listing | A new resume | A sample opening line only |
| Prepare for an HR call | When a user reports a call | Profile and one listing | Likely questions and answers | Templates, `site/match.js` |

**What will move the cost most**

- Changing the resume is likely the biggest cost, because it grows with every application. At 40 jobs a week, Assist can reach about 170 resumes a month per user if they say yes to all.
- Matching should use normal code first (city, pay, notice period, skills). Only a shortlist should go to the AI.
- Reading a listing should be done once and saved.
- Weekly jobs and Autopilot do not need an instant answer, so batch processing is worth checking.

**Cost per user a month** = the sum over all steps of (calls a month) x (input tokens x input price + output tokens x output price).

**Still to measure or decide:** tokens in a real Indian resume and a real listing, how often Assist users say yes, Autopilot's weekly number, new listings a day, and which model does each step. SMS codes, email, hosting and the people who check applications are separate costs.

Current prices: https://platform.claude.com/docs/en/about-claude/pricing

## Where things are

| Path | What it is |
|---|---|
| `site/` | The current website. Plain HTML, CSS and JavaScript, no build step |
| `site/api.js` | The mock backend. Every function here becomes a real API call |
| `site/match.js` | Matching rules and the profile score |
| `site/onboarding.js` | The questions, which change with each answer |
| `site/dashboard.js` | Jobs, Applied, HR calls, My score and Email |
| `docs/requirements.md` | **Start here.** What we need from the customer, and how each plan works |
| `docs/` | Also has the early product plan and the product audit |
| `archive/` | Older versions of the site, kept for reference |

## Rules we have decided

- No promise of a job or an HR call anywhere.
- Login is by phone and SMS code only. Email is used only to send jobs.
- A resume may only reword true facts. It never invents experience.
