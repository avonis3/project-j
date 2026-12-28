# Product audit, 22 Dec 2026

## The user's need

People don't come to us because they want "AI". They come because **they apply, HR doesn't call, and nobody tells them why.**

What the research says:
- Recruiters' first call is about joining date, current and expected pay, and location. Candidates report being dropped on notice period alone (forum and Glassdoor posts, not hard data).
- 93% of people in an Indeed survey in India had met a suspicious job offer. 46% of the people surveyed said they lost money to one. ([Business Today](https://www.businesstoday.in/jobs/story/more-than-9-in-10-job-seekers-encounter-fake-job-offers-542006-2026-07-09), 1,161 people)

So the need is, in order: **1. Tell me what's stopping me. 2. Show me jobs that would really take me. 3. Get me ready for the call. 4. Then apply for me.** The old site started at step 4.

## What was broken

| Problem | Who it hurt | Fix |
|---|---|---|
| Free users could not apply to anything, and paid plans aren't open | Everyone | Free users get 3 jobs and a guided way to apply themselves |
| We knew why each job was closed, and hid it at the bottom of the page | Everyone | It is now the product: the result page and the "What's stopping me" tab |
| 7 years in support counted as 7 years in data | People changing fields | We ask how much experience is in the new work |
| "Any graduate" jobs shown to 12th pass users | 12th pass | Education is checked for every job |
| Full-time jobs shown to 2nd-year students | Students | "Still studying" is its own path, and internships get their own board |
| People changing fields who still had a job were never asked their notice period or company | Changers | "Are you working?" and "Is this a new field?" are now separate questions |
| The payoff came only after about 30 questions | Everyone | The board reacts after every answer, starting on the home page |
| Nothing about scams | Everyone | A safety section, and a warning in the HR call sheet |

## The journeys

Every question must pass one test: **does a job that's still open to this person depend on the answer?** If not, we don't ask.

| Person | Gets asked | Never asked |
|---|---|---|
| Student | Finishing year, backlogs, stipend | Experience, notice, salary, company |
| Fresher | Pass-out year, 60% rule, backlogs, bond | Past company, current CTC |
| Working | Notice, company to hide from, current CTC. Pass-out year only if a fresher job is still open to them | Backlogs |
| Not working now | Gap, joining date, last CTC | Notice, current company |
| Changing fields | How much experience is in the new work | Nothing that assumes they're new to working |
| 12th pass, field sales | Two-wheeler, local language, six-day week | Degree, 60% rule |

In the final test runs, people got 13 to 23 questions out of 31.

## What we should measure

**First real value:** the person sees why jobs are closed to them and opens at least one job they pass. This is our best guess until we have data.

1. Share of people who start the check and reach the result.
2. Share who save it with their number.
3. Share who apply to at least 1 job in 7 days.
4. HR calls per 10 applications, from what people log. **This is the number that proves the idea.**

## Still open (founder decisions)

- **3 free jobs a week:** right number?
- **Company name, support contact, GST, Terms, Privacy, Refunds.** Needed before launch.
- **Job rules at scale:** the scraping team must pull notice, batch, cut-off, bond and shift out of real listings. Many listings don't state them. When a rule is missing we should say "not stated", never guess.
- **The safety promise** that jobs come only from company careers pages is a rule the scraping team has to keep.
