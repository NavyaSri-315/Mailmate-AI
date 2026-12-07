/**
 * Built-in email template categories for Mailmate-AI.
 */

export const EMAIL_TEMPLATES = [
  {
    id: "leave-request",
    name: "Leave Request",
    description: "Request academic or workplace leave with clear dates and reason.",
    purpose: "Request leave of absence for a specified period and seek approval.",
    defaultTone: "formal",
    sampleSubject: "Leave Request – [Duration] ([Start Date] to [End Date])",
    sampleBody:
      "Respected Sir/Madam,\n\nI am writing to formally request leave of absence for [Duration], from [Start Date] to [End Date], due to [Reason].\n\nDuring my absence, I will ensure that all pending assignments, responsibilities, and deliverables are completed in advance or handed over to [Colleague / Classmate Name] so that regular work is not disrupted. I will also remain reachable via [Phone / Email] in case anything urgent requires my attention.\n\nI kindly request you to approve my leave for this period. I will resume my duties on [Return Date] and catch up promptly on any updates missed while away.\n\nThank you for your time and consideration.\n\nSincerely,\n[Your Name]\n[Roll Number / Employee ID]\n[Department]",
    contextPlaceholder:
      "e.g., I need 5 days leave from Dec 10 to Dec 14 to attend my sister's wedding. Address to my CSE HOD.",
  },
  {
    id: "internship-application",
    name: "Internship Application",
    description: "Apply for an internship role with your skills and availability.",
    purpose: "Express interest in an internship opportunity and highlight relevant background.",
    defaultTone: "professional",
    sampleSubject: "Application for [Internship Role] Internship – [Your Name]",
    sampleBody:
      "Dear [Hiring Manager / Recruiter Name],\n\nI am writing to express my strong interest in the [Internship Role] internship at [Company / Organization Name]. I am currently pursuing [Degree / Program] at [Institution Name], where I have built a solid foundation in [Key Skills / Domain].\n\nThrough my academic coursework and hands-on work on [Project / Experience], I have gained practical experience with [Tools / Technologies] and developed strong problem-solving and collaboration skills. I am particularly drawn to [Company / Organization Name] because of [Specific Interest in Company / Team].\n\nI am available for the internship from [Start Date / Availability] and have attached my resume for your review. I would welcome the opportunity to discuss how I can contribute to your team.\n\nThank you for your time and consideration.\n\nSincerely,\n[Your Name]\n[Phone Number]\n[Email / Portfolio Link]",
    contextPlaceholder:
      "e.g., Applying for a Summer 2027 Backend Intern role at Acme Tech. I am a 3rd-year CSE student skilled in Python and FastAPI.",
  },
  {
    id: "job-application",
    name: "Job Application",
    description: "Submit a formal application for a full-time or part-time position.",
    purpose: "Apply for an open job position and request an interview opportunity.",
    defaultTone: "professional",
    sampleSubject: "Application for [Position] – [Your Name]",
    sampleBody:
      "Dear [Hiring Manager Name / Hiring Team],\n\nI am excited to submit my application for the [Position] opening at [Company Name]. With [Years / Background] of experience in [Relevant Field / Skills], I am confident in my ability to contribute meaningfully to your team's goals.\n\nIn my previous work with [Previous Company / Project], I focused on [Key Achievement or Responsibility], which strengthened my expertise in [Core Skills / Tools]. I admire [Company Name]'s work in [Industry / Product Area] and would value the opportunity to bring the same dedication and results-driven mindset to this role.\n\nPlease find my resume attached for your consideration. I would appreciate the chance to discuss my qualifications in an interview at your convenience.\n\nThank you for your time and review.\n\nBest regards,\n[Your Name]\n[Phone Number]\n[LinkedIn / Portfolio]",
    contextPlaceholder:
      "e.g., Applying for Junior Software Engineer at Nova Systems. Highlight 1 year of React and Node.js project experience.",
  },
  {
    id: "meeting-request",
    name: "Meeting Request",
    description: "Schedule a one-on-one or team meeting with an agenda and time.",
    purpose: "Request a meeting, state the agenda clearly, and propose a time slot.",
    defaultTone: "professional",
    sampleSubject: "Meeting Request: [Topic / Agenda]",
    sampleBody:
      "Dear [Recipient Name / Title],\n\nI hope you are doing well. I am writing to request a brief meeting with you to discuss [Topic / Agenda] and align on [Key Objective / Next Steps].\n\nDuring the meeting, I would like to cover [Agenda Point 1] and [Agenda Point 2], which should take approximately [Duration]. Would [Meeting Date] at [Meeting Time] work for your schedule? If that time is not convenient, please let me know a few slots that suit you best, and I will gladly adjust.\n\nPlease also let me know if you prefer to meet in person at [Location] or via [Video Call / Link]. I will share any relevant documents ahead of our discussion.\n\nThank you for your time, and I look forward to speaking with you.\n\nBest regards,\n[Your Name]\n[Role / Department]",
    contextPlaceholder:
      "e.g., Requesting a 15-minute meeting with Prof. Rao on Friday afternoon to review my final year project proposal.",
  },
  {
    id: "apology-email",
    name: "Apology Email",
    description: "Apologize sincerely for a delay, mistake, or missed commitment.",
    purpose: "Acknowledge an issue sincerely, take responsibility, and outline next steps.",
    defaultTone: "formal",
    sampleSubject: "Sincere Apologies Regarding [Issue / Situation]",
    sampleBody:
      "Dear [Recipient Name / Title],\n\nI am writing to offer my sincere apologies for [Issue / Delay / Mistake] on [Date / Occasion]. I take full responsibility for this oversight and understand the inconvenience and disruption it may have caused.\n\nThe situation occurred due to [Brief Factual Explanation], though I recognize that this does not excuse the delay. To resolve the matter immediately, I have [Corrective Action Taken] and put steps in place to ensure that [Preventive Step] going forward.\n\nPlease let me know if there is anything further I can do to make this right. Thank you very much for your patience, understanding, and continued support.\n\nSincerely,\n[Your Name]\n[Role / ID]",
    contextPlaceholder:
      "e.g., Apologize to my team lead for missing yesterday's status update due to a family emergency and confirm I have uploaded it now.",
  },
  {
    id: "complaint-email",
    name: "Complaint Email",
    description: "Raise a formal concern or service issue and request resolution.",
    purpose: "Report a specific issue factually and request timely resolution.",
    defaultTone: "formal",
    sampleSubject: "Formal Complaint Regarding [Issue / Reference Number]",
    sampleBody:
      "Dear [Recipient / Support Team],\n\nI am writing to formally bring to your attention an issue regarding [Product / Service / Situation], under reference [Reference / Account Number]. On [Date], I experienced [Factual Description of Issue], which has caused [Impact / Inconvenience].\n\nI have already attempted [Prior Steps Taken, if any], but the matter remains unresolved. For your verification, I am happy to provide [Supporting Details / Receipts / Screenshots] upon request.\n\nI kindly request that your team investigate this issue promptly and provide [Requested Resolution] within [Expected Timeframe]. Please let me know once an update is available.\n\nThank you for your prompt attention to this matter.\n\nSincerely,\n[Your Name]\n[Contact Information]\n[Reference / Account ID]",
    contextPlaceholder:
      "e.g., Report an incorrect hostel fee charge of Rs. 5000 on my semester invoice #INV-204 and request correction.",
  },
  {
    id: "thank-you-email",
    name: "Thank You Email",
    description: "Express genuine appreciation after help, an interview, or mentorship.",
    purpose: "Express gratitude clearly and reinforce a positive professional relationship.",
    defaultTone: "friendly",
    sampleSubject: "Thank You – [Occasion / Topic]",
    sampleBody:
      "Dear [Recipient Name],\n\nI wanted to extend my heartfelt thanks for [Specific Help / Interview / Guidance] on [Date / Occasion]. I truly appreciate the time and thoughtfulness you shared with me regarding [Topic].\n\nYour insights on [Key Takeaway / Advice] were especially valuable and have already helped me [Next Step / Improvement]. Support like yours makes a meaningful difference, and I am genuinely grateful for your generosity.\n\nPlease let me know if I can ever assist you in return, and I look forward to staying in touch.\n\nWarm regards,\n[Your Name]\n[Role / Contact Information]",
    contextPlaceholder:
      "e.g., Thank Dr. Mehta for reviewing my research paper draft and sharing constructive feedback.",
  },
  {
    id: "project-submission",
    name: "Project Submission",
    description: "Submit an academic or work project with deliverables and notes.",
    purpose: "Submit completed project deliverables clearly and invite feedback.",
    defaultTone: "academic",
    sampleSubject: "Project Submission: [Project Name] – [Course / Team Name]",
    sampleBody:
      "Respected [Professor / Manager Name],\n\nPlease find attached our submission for [Project Name] as part of [Course / Department / Sprint], submitted ahead of the [Submission Deadline] deadline.\n\nThis submission covers [Brief Project Scope / Objective] and includes the following deliverables:\n- [Deliverable 1]\n- [Deliverable 2]\n- [Deliverable 3]\n\nAll components have been tested and verified according to the provided guidelines. If any additional documentation, source files, or clarifications are required, please let me know and I will share them promptly.\n\nThank you for your guidance throughout this project.\n\nSincerely,\n[Your Name]\n[Roll Number / Team ID]\n[Course / Department]",
    contextPlaceholder:
      "e.g., Submitting the DBMS Mini Project report and source code zip to Prof. Nair before today's 5 PM deadline.",
  },
  {
    id: "follow-up-email",
    name: "Follow-up Email",
    description: "Politely check in on a pending application, request, or thread.",
    purpose: "Follow up courteously on an earlier message or pending decision.",
    defaultTone: "professional",
    sampleSubject: "Following Up: [Previous Subject / Topic]",
    sampleBody:
      "Dear [Recipient Name],\n\nI hope this message finds you well. I am writing to kindly follow up on my earlier email regarding [Topic / Application], which I sent on [Original Date].\n\nI remain very interested in [Opportunity / Next Steps] and wanted to check if there are any updates on the current status or timeline. If your team requires any additional information, clarification, or supporting documents from my side, I would be glad to provide them right away.\n\nThank you for your time and consideration. I look forward to hearing from you when convenient.\n\nBest regards,\n[Your Name]\n[Contact Information]",
    contextPlaceholder:
      "e.g., Follow up with HR at BrightCloud regarding my Data Analyst interview held last Tuesday.",
  },
  {
    id: "permission-request",
    name: "Permission Request",
    description: "Seek formal approval for an event, lab access, or exception.",
    purpose: "Request official permission with clear details and justification.",
    defaultTone: "formal",
    sampleSubject: "Request for Permission: [Activity / Purpose]",
    sampleBody:
      "Respected Sir/Madam,\n\nI am writing to kindly request permission for [Activity / Request] scheduled for [Date / Duration] at [Location / Department].\n\nThe objective of this request is [Brief Purpose / Justification], which will benefit [Participants / Team / Coursework]. We have planned the schedule carefully and will ensure that all institutional rules, safety protocols, and guidelines are strictly followed throughout.\n\nShould you need any further details or a formal proposal for review, I would be happy to provide them. Thank you for considering our request.\n\nSincerely,\n[Your Name]\n[Roll Number / Role]\n[Department]",
    contextPlaceholder:
      "e.g., Request permission from the Principal to use the main auditorium for our coding club workshop on Saturday.",
  },
  {
    id: "recommendation-request",
    name: "Recommendation Request",
    description: "Ask a professor or manager for a letter of recommendation.",
    purpose: "Politely request a recommendation letter with program and deadline details.",
    defaultTone: "academic",
    sampleSubject: "Request for Letter of Recommendation – [Your Name]",
    sampleBody:
      "Respected [Professor / Manager Name],\n\nI hope you are doing well. I am currently applying for [Program / Opportunity] at [Institution / Organization], and I would be deeply honored if you would consider writing a letter of recommendation on my behalf.\n\nHaving worked under your guidance in [Course / Project / Role], I believe your perspective on my academic performance and work ethic would be invaluable to my application. The submission deadline is [Deadline Date], and I would be happy to share my updated resume, statement of purpose, and submission instructions if you agree.\n\nPlease let me know if your schedule permits this. Thank you very much for your time and continued mentorship.\n\nSincerely,\n[Your Name]\n[Roll Number / Role]",
    contextPlaceholder:
      "e.g., Ask Prof. Kulkarni for a recommendation letter for MS in Computer Science applications due Jan 15.",
  },
  {
    id: "event-invitation",
    name: "Event Invitation",
    description: "Invite colleagues, students, or guests to an upcoming event.",
    purpose: "Share event details clearly and invite recipients to attend or RSVP.",
    defaultTone: "friendly",
    sampleSubject: "Invitation: [Event Name] on [Date]",
    sampleBody:
      "Dear [Recipient / Team],\n\nWe are delighted to invite you to [Event Name], taking place on [Date] from [Start Time] to [End Time] at [Venue / Meeting Link].\n\nThe event will feature [Key Highlights / Sessions / Speakers] and offers a great opportunity to [Event Benefit / Networking / Learning]. Your presence would mean a great deal to our organizing team and participants.\n\nKindly confirm your availability by [RSVP Date] via [RSVP Link / Reply] so we can make the necessary arrangements. Please reach out if you have any questions.\n\nWarm regards,\n[Your Name / Organizing Team]\n[Organization / Department]",
    contextPlaceholder:
      "e.g., Invite CSE faculty and students to the Annual Tech Symposium on March 20 at 10 AM in Seminar Hall B.",
  },
];
