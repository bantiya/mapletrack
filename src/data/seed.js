// Starting data, transcribed from the Google Sheet screenshot.
// Cells that were cut off in the screenshot (long links / comments) are left blank or end with "…".
// Step 2 (Google Sheet sync) replaces this with the real sheet contents.
const base = { link: '', feesCad: null, feesApprox: false, feesNote: '', duration: '', deadline: '', appFee: '', comments: '', coop: false, status: 'Researching' }

export const SEED = [
  { ...base, id: 'mcgill-msc-nonthesis', university: 'McGill University', course: 'MSc in Computer Science (Non-Thesis)', rank: 'C-2', link: 'https://www.cs.mcgill.ca/graduate/masters/mscnonthesis/', feesNote: 'See McGill tuition page', duration: '16 months', deadline: '2026-12-15', comments: 'Optional Co-op', coop: true },
  { ...base, id: 'waterloo-mdsai', university: 'University of Waterloo', course: 'Masters in Data Science and Artificial Intelligence (Co-op)', rank: 'C-2', feesCad: 56448, duration: '16 months', deadline: '2027-01-15', comments: "Honours bachelor's degree or equiva…", coop: true },
  { ...base, id: 'ottawa-ai', university: 'University of Ottawa', course: 'Masters in Computer Science - Applied Artificial Intelligence', rank: 'C-10', feesCad: 34658.1, feesApprox: true, duration: '2 years', deadline: '2027-01-15', comments: 'choose the co-op with course bas…', coop: true },
  { ...base, id: 'concordia-acs', university: 'Concordia University', course: 'Masters in Applied Computer Science', rank: 'C-17/26', feesCad: 37780, duration: '1-2 years', deadline: '2027-03-01', coop: true },
  { ...base, id: 'dalhousie-masc', university: 'Dalhousie University', course: 'MASc in Applied Computer Science', rank: 'C-14', feesCad: 36772.09, duration: '16 months', deadline: '2027-04-01', appFee: 'Log in to find out', comments: 'Dalhousie Academic Calendars', coop: true },
  { ...base, id: 'windsor-applied-computing', university: 'University of Windsor', course: 'Masters in Applied Computing', rank: 'C-19', link: 'https://www.uwindsor.ca/graduate-studies/305/applied-computing', feesCad: 35140, duration: '16-20 (internship)', deadline: '2027-05-15', comments: 'no proper mention of fees and deadl…', coop: true },
  { ...base, id: 'carleton-meng-dsai', university: 'Carleton University', course: 'MEng in Data Science, Analytics, and Artificial Intelligence', rank: 'C-18', feesCad: 66324, feesApprox: true, duration: '2 years', deadline: '2027-01-10' },
  { ...base, id: 'queens-msc-computing', university: "Queen's University", course: 'MSc in Computing (Course Work)', rank: 'C-11', deadline: '2027-01-15' },
  { ...base, id: 'sfu-prof-cs-big-data', university: 'Simon Fraser University', course: 'MSc in Professional Computer Science - Big Data', rank: 'C-8', feesCad: 55424, duration: '16-20 months', deadline: '2027-01-19' },
  { ...base, id: 'carleton-msc-ai', university: 'Carleton University', course: 'Masters in Computer Science - Applied Artificial Intelligence', rank: 'C-18', duration: '2 years', deadline: '2027-01-20', comments: 'Thesis based. or research project based' },
  { ...base, id: 'ubc-mds', university: 'The University of British Columbia, Vancouver', course: 'Masters in Data Science', rank: 'C-3: I-44', feesCad: 59767.92, duration: '10 months', deadline: '2027-01-31', appFee: '$168.25' },
  { ...base, id: 'uvic-meng-ads', university: 'University of Victoria', course: 'MEng in Applied Data Science', rank: 'C-16', feesCad: 42501, duration: '1 year', deadline: '2027-04-30', appFee: '$187.00' },
]
