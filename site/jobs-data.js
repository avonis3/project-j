// J. SAMPLE job catalog for the prototype. Every company and job here is made up.
// The real catalog comes from the scraping team (company career pages). Keep the same fields:
//   id, title, family, company, companyType, industry, city, mode, expMin, expMax,
//   ctcMin, ctcMax (₹ lakh a year), jobType, shift, bond (years), edu, cutoff (%), noBacklogs,
//   language, englishMin, immediate, travel, vehicle, laptop, sixDay, batch[], returner,
//   skills[], about, postedDays, openings, source
(function () {
  const YEAR = new Date().getFullYear();
  const FAMILIES = {
    frontend:  { titles: ['Frontend Developer', 'React Developer', 'UI Developer'], base: 4.5, skills: ['React', 'JavaScript', 'TypeScript', 'HTML/CSS', 'Redux', 'Next.js', 'Git', 'REST APIs', 'Jest'], tech: true },
    backend:   { titles: ['Backend Developer', 'Node.js Developer', 'Java Developer', 'Python Developer'], base: 5, skills: ['Node.js', 'Java', 'Spring Boot', 'Python', 'Django', 'SQL', 'REST APIs', 'AWS', 'Microservices', 'Git'], tech: true },
    fullstack: { titles: ['Full Stack Developer', 'MERN Stack Developer'], base: 5.5, skills: ['React', 'Node.js', 'JavaScript', 'MongoDB', 'SQL', 'REST APIs', 'Git', 'AWS', 'TypeScript'], tech: true },
    qa:        { titles: ['QA Engineer', 'Software Test Engineer', 'Automation Tester'], base: 3.5, skills: ['Manual testing', 'Selenium', 'Test cases', 'JIRA', 'API testing', 'Postman', 'Java', 'SQL'], tech: true },
    devops:    { titles: ['DevOps Engineer', 'Cloud Engineer'], base: 6, skills: ['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'Linux', 'Terraform', 'Git', 'Python'], tech: true },
    datasci:   { titles: ['Data Scientist', 'Machine Learning Engineer'], base: 7, skills: ['Python', 'Machine learning', 'SQL', 'Statistics', 'Pandas', 'TensorFlow', 'Deep learning'], tech: true },
    data:      { titles: ['Data Analyst', 'MIS Analyst', 'Business Intelligence Analyst'], base: 4, skills: ['SQL', 'Excel', 'Power BI', 'Tableau', 'Python', 'Statistics', 'Dashboards'] },
    product_analyst: { titles: ['Product Analyst'], base: 6, skills: ['SQL', 'A/B tests', 'Mixpanel', 'Excel', 'Python', 'Dashboards', 'Stakeholder management'] },
    business_analyst: { titles: ['Business Analyst'], base: 5, skills: ['Requirements gathering', 'SQL', 'Excel', 'JIRA', 'Process mapping', 'Stakeholder management', 'Power BI'] },
    pm:        { titles: ['Associate Product Manager', 'Product Manager'], juniorTitles: ['Associate Product Manager'], base: 9, skills: ['Roadmapping', 'User research', 'JIRA', 'SQL', 'A/B tests', 'Stakeholder management', 'Wireframing'] },
    design:    { titles: ['UI/UX Designer', 'Product Designer', 'Graphic Designer'], base: 4, skills: ['Figma', 'User research', 'Prototyping', 'Design systems', 'Usability testing', 'Wireframing', 'Adobe Illustrator'] },
    marketing: { titles: ['Digital Marketing Executive', 'Performance Marketing Manager', 'SEO Specialist', 'Social Media Manager'], juniorTitles: ['Digital Marketing Executive', 'SEO Specialist'], base: 3.5, skills: ['SEO', 'Google Ads', 'Meta Ads', 'Google Analytics', 'Content marketing', 'Email marketing', 'Social media'] },
    content:   { titles: ['Content Writer', 'Copywriter'], base: 3, skills: ['SEO writing', 'Copywriting', 'Research', 'WordPress', 'Editing', 'Social media'] },
    sales:     { titles: ['Sales Executive', 'Business Development Executive', 'Inside Sales Associate', 'Field Sales Officer'], base: 3, skills: ['CRM', 'Lead generation', 'Negotiation', 'Cold calling', 'B2B sales', 'Target achievement', 'Communication'], lang: true },
    support:   { titles: ['Customer Support Executive', 'Customer Success Associate', 'Technical Support Engineer'], base: 2.6, skills: ['Communication', 'Zendesk', 'Ticketing', 'CRM', 'Escalation handling', 'Troubleshooting', 'Email support'], lang: true, shifts: true },
    hr:        { titles: ['HR Recruiter', 'Talent Acquisition Executive', 'HR Executive'], base: 3, skills: ['Sourcing', 'Screening', 'Job portals', 'Interview scheduling', 'Onboarding', 'HRMS', 'Payroll basics'] },
    operations:{ titles: ['Operations Executive', 'Supply Chain Analyst'], base: 3.2, skills: ['Excel', 'Process improvement', 'Vendor management', 'Inventory', 'SAP', 'Reporting'] },
    finance:   { titles: ['Accounts Executive', 'Financial Analyst'], base: 3.5, skills: ['Tally', 'GST', 'Excel', 'Accounting', 'Financial modelling', 'Reconciliation'] },
  };

  const ABOUT = {
    frontend: 'Build and improve the screens customers use, working with designers and backend developers.',
    backend: 'Build the APIs and services behind the product, and keep them fast and reliable.',
    fullstack: 'Work across the frontend and backend to ship features end to end.',
    qa: 'Test new features before release, write test cases and report bugs clearly.',
    devops: 'Keep deployments, servers and cloud costs under control, and automate releases.',
    datasci: 'Build models from company data and turn them into features or decisions.',
    data: 'Pull data, build dashboards and reports, and answer business questions with numbers.',
    product_analyst: 'Track how customers use the product and help the product team decide what to build.',
    business_analyst: 'Turn business needs into clear requirements and track that they get delivered.',
    pm: 'Decide what the team builds next, write specs and work with design and engineering.',
    design: 'Design screens and flows, test them with users and hand them to developers.',
    marketing: 'Plan and run campaigns, and report on what brings in customers.',
    content: 'Write articles, ads and social posts that bring in and convert customers.',
    sales: 'Find and win new customers and hit monthly targets.',
    support: 'Help customers by phone, chat or email and solve their problems quickly.',
    hr: 'Find, screen and schedule candidates, and help new joiners settle in.',
    operations: 'Keep day-to-day operations running: vendors, stock, reports and process fixes.',
    finance: 'Handle accounts, GST, reconciliations and reports for the finance team.',
  };

  // [name, type, industry]
  const COMPANIES = [
    ['Northpeak Labs', 'startup', 'Product/SaaS'], ['Kestrel Fintech', 'startup', 'Fintech'],
    ['Saffron Logistics', 'midsize', 'Logistics'], ['Tidewater Health', 'large', 'Healthcare'],
    ['Banyan Retail', 'large', 'E-commerce/Retail'], ['Monsoon Analytics', 'startup', 'Analytics'],
    ['Copperleaf Systems', 'large', 'IT services'], ['Lotus Ledger Finance', 'large', 'Banking/Finance'],
    ['Riverstone Insurance', 'large', 'Banking/Finance'], ['Tamarind Foods', 'midsize', 'FMCG'],
    ['Vayu Mobility', 'startup', 'Automotive/EV'], ['Kaveri Softworks', 'midsize', 'IT services'],
    ['Nimbus Learning', 'startup', 'Edtech'], ['Quillstone Media', 'midsize', 'Media'],
    ['Orbitwave Telecom', 'large', 'Telecom'], ['Saltpan Labs', 'startup', 'Product/SaaS'],
    ['Neemtree Health', 'startup', 'Healthcare'], ['Jharokha Studio', 'startup', 'Design/Agency'],
    ['Northpost', 'startup', 'E-commerce/Retail'], ['Pinecrest Capital', 'midsize', 'Banking/Finance'],
    ['Deccan Grid Corporation', 'government', 'Energy'], ['Narmada Transit Services', 'government', 'Transport'],
    ['Brightmill Industries', 'large', 'Manufacturing'], ['Hilltop Process Services', 'midsize', 'BPO/KPO'],
    ['Coral Bay Travel', 'midsize', 'Travel'], ['Mango Grove Consulting', 'midsize', 'Consulting'],
    ['Silverkey Security', 'startup', 'IT services'], ['Greenfold Agritech', 'startup', 'Agritech'],
    ['Ferngate Pharma', 'large', 'Healthcare'], ['Anchorline Shipping', 'large', 'Logistics'],
  ];

  const CITIES = ['Bengaluru', 'Pune', 'Hyderabad', 'Mumbai', 'Delhi NCR', 'Chennai', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Kochi', 'Indore', 'Chandigarh', 'Coimbatore', 'Lucknow', 'Bhubaneswar'];
  const CITY_LANG = { Chennai: 'Tamil', Coimbatore: 'Tamil', Hyderabad: 'Telugu', Bengaluru: 'Kannada', Kolkata: 'Bengali', Mumbai: 'Marathi', Pune: 'Marathi', Ahmedabad: 'Gujarati', Kochi: 'Malayalam', Bhubaneswar: 'Odia', Chandigarh: 'Punjabi', 'Delhi NCR': 'Hindi', Jaipur: 'Hindi', Lucknow: 'Hindi', Indore: 'Hindi' };
  const EXP_BANDS = [[0, 1], [0, 2], [0, 2], [0, 3], [1, 3], [1, 4], [2, 5], [3, 6], [4, 8], [5, 9], [8, 12]];
  // Big hiring cities show up more often, like real listings.
  const CITY_WEIGHTS = [...CITIES, 'Bengaluru', 'Bengaluru', 'Bengaluru', 'Pune', 'Pune', 'Hyderabad', 'Hyderabad', 'Mumbai', 'Mumbai', 'Delhi NCR', 'Delhi NCR', 'Chennai', 'Chennai'];

  // Small seeded random generator, so the sample catalog is the same on every load.
  let seed = 20261216;
  const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const chance = (p) => rand() < p;
  const round1 = (n) => Math.round(n * 10) / 10;

  const JOBS = [];
  Object.entries(FAMILIES).forEach(([family, f]) => {
    for (let i = 0; i < 420; i++) {
      const isIntern = i >= 320;   // 320 jobs and 100 internships for each kind of work
      const [name, companyType, industry] = pick(COMPANIES);
      const [expMin, expMax] = isIntern ? [0, 1] : pick(EXP_BANDS);
      const city = pick(CITY_WEIGHTS);
      const r = rand();
      const mode = r < 0.2 ? 'remote' : r < 0.55 ? 'hybrid' : 'office';
      const internship = isIntern;
      const contract = !internship && chance(0.1);
      const typeBoost = companyType === 'large' ? 1.15 : companyType === 'government' ? 0.95 : 1;
      const ctcMin = round1(f.base * (1 + expMin * 0.32) * typeBoost * (0.85 + rand() * 0.3));
      const ctcMax = round1(ctcMin * (1.3 + rand() * 0.35));
      const shift = f.shifts ? pick(['day', 'day', 'rotational', 'rotational', 'night']) : chance(0.08) ? 'rotational' : 'day';
      const fresherLarge = expMin === 0 && (companyType === 'large' || industry === 'IT services');
      const pool = expMin < 3 && f.juniorTitles ? f.juniorTitles : f.titles.filter((t) => expMin >= 3 || !/Manager/.test(t));
      const title = expMin >= 5 && !/Manager|Lead/.test(pool[0]) && chance(0.5) ? `Senior ${pick(pool)}` : pick(pool);
      const skills = [...f.skills].sort(() => rand() - 0.5).slice(0, 4 + Math.floor(rand() * 2));
      const fieldy = family === 'sales' || family === 'operations';
      const shifty = f.shifts || family === 'sales' || family === 'operations';
      const isField = /Field/.test(title);
      JOBS.push({
        id: `${family}-${i + 1}`,
        title, family, company: name, companyType, industry, city: mode === 'remote' ? 'Remote' : city, mode,
        expMin, expMax, ctcMin: internship ? round1(1.8 + rand()) : ctcMin, ctcMax: internship ? round1(2.6 + rand() * 1.2) : ctcMax,
        jobType: internship ? 'internship' : contract ? 'contract' : 'fulltime',
        shift,
        bond: fresherLarge && chance(0.45) ? pick([1, 2]) : 0,
        // '10th' = 10th pass or ITI is enough, '12th' = 12th pass is enough, 'any' = any graduate
        edu: (['support', 'sales', 'operations'].includes(family) && chance(0.55)) || (['design', 'content', 'marketing'].includes(family) && chance(0.45)) ? '12th' : f.tech && expMin === 0 ? 'tech' : family === 'datasci' && chance(0.5) ? 'masters' : family === 'finance' && chance(0.5) ? 'commerce' : 'any',
        cutoff: expMin === 0 && chance(0.35) ? 60 : 0,
        noBacklogs: expMin === 0 && f.tech && chance(0.5),
        // Campus-style fresher jobs only take recent pass-outs.
        batch: expMin === 0 && chance(0.45) ? (chance(0.5) ? [YEAR, YEAR + 1] : [YEAR - 1, YEAR, YEAR + 1]) : null,
        language: f.lang && mode !== 'remote' && chance(0.5) ? CITY_LANG[city] : null,
        englishMin: f.lang || family === 'hr' ? pick(['basic', 'conversational', 'conversational', 'fluent']) : family === 'content' ? 'fluent' : null,
        immediate: chance(0.22),
        travel: isField ? 'field' : family === 'sales' && chance(0.4) ? 'some' : 'none',
        vehicle: isField || (fieldy && chance(0.2)),
        laptop: mode === 'remote' && chance(0.55),
        sixDay: shifty && chance(0.4),
        returner: companyType === 'large' && chance(0.12),
        skills,
        about: ABOUT[family],
        postedDays: Math.floor(rand() * 21),
        openings: 1 + Math.floor(rand() * 4),
        source: 'Company careers page',
      });
    }
  });

  // Some field, warehouse and support jobs take 10th pass and ITI too.
  JOBS.filter((j) => j.edu === '12th' && ['sales', 'operations', 'support'].includes(j.family)).forEach((j, i) => { if (i % 3 === 0) j.edu = '10th'; });

  // Free-text role → family. Used for the target role chips and for the resume check.
  // Order matters: specific patterns first, generic "analyst" last.
  const ROLE_MAP = [
    [/front.?end|react|ui developer|angular|vue/i, 'frontend'],
    [/back.?end|node|java\b|python developer|golang|spring|php/i, 'backend'],
    [/full.?stack|mern|mean|software (engineer|developer)|\bsde\b|web developer|programmer/i, 'fullstack'],
    [/\bqa\b|tester|testing|test engineer|quality assurance/i, 'qa'],
    [/devops|cloud|sre|site reliability/i, 'devops'],
    [/data scien|machine learning|\bml\b|\bai engineer/i, 'datasci'],
    [/product analyst/i, 'product_analyst'],
    [/business analyst/i, 'business_analyst'],
    [/^(?!.*account executive).*(financ|accounts?\b|accountant|tally|\bca\b|audit)/i, 'finance'],
    [/operation|supply chain|logistic|procurement|inventory/i, 'operations'],
    [/data analyst|\bmis\b|business intelligence|\bbi\b|reporting analyst|analyst/i, 'data'],
    [/product manager|\bapm\b|product owner/i, 'pm'],
    [/design|\bux\b|\bui\b|graphic/i, 'design'],
    [/market|seo|social media|growth|performance/i, 'marketing'],
    [/content|copy|writer/i, 'content'],
    [/sales|business development|\bbd\b|account executive|telecall/i, 'sales'],
    [/support|customer|success|service|call cent|\bbpo\b/i, 'support'],
    [/\bhr\b|recruit|talent|human resource/i, 'hr'],
  ];
  const familyOf = (role) => (ROLE_MAP.find(([re]) => re.test(role || '')) || [null, null])[1];

  const ROLE_SUGGESTIONS = [...new Set(Object.values(FAMILIES).flatMap((f) => f.titles))];
  const SKILLS_FOR = (families) => [...new Set(families.flatMap((fam) => (FAMILIES[fam] ? FAMILIES[fam].skills : [])))];
  const ALL_SKILLS = SKILLS_FOR(Object.keys(FAMILIES));
  const INDUSTRIES = [...new Set(COMPANIES.map((c) => c[2]))].sort();

  window.JOBS_DATA = { JOBS, FAMILIES, CITIES, INDUSTRIES, ROLE_SUGGESTIONS, ALL_SKILLS, SKILLS_FOR, familyOf };
})();
