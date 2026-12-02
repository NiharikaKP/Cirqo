// The demo content used by scripts/seed.js. Only data lives here, no logic.
//
// A conversation is a list of blocks. A block starts `ago` hours before the seed runs, and its
// messages follow each other a few minutes apart, so the demo always looks recent.
// A message is [userKey, text] or [userKey, text, { react, replies }]:
//   react:   { emoji: [userKey, ...] }
//   replies: a list of messages (same format, no nested replies) that form a thread.
// Mentions use the contract's token: "@" + the full name without spaces, e.g. @MeeraNair.

export const PASSWORD = "demo1234";
export const WORKSPACE_NAME = "JECRC Dev Club";

export const USERS = {
  aarav: { name: "Aarav Mehta", email: "aarav@cirqo.dev" },
  riya: { name: "Riya Sharma", email: "riya@cirqo.dev" },
  kabir: { name: "Kabir Khan", email: "kabir@cirqo.dev" },
  meera: { name: "Meera Nair", email: "meera@cirqo.dev" },
};

// Aarav created the workspace, so he is its admin. Meera has not joined #backend on purpose,
// so the demo can show joining a public channel. #core-team is private: Meera can't see it.
export const CHANNELS = [
  { name: "general", type: "public", members: ["aarav", "riya", "kabir", "meera"] },
  { name: "frontend", type: "public", members: ["aarav", "riya", "meera"] },
  { name: "backend", type: "public", members: ["aarav", "riya", "kabir"] },
  { name: "placements", type: "public", members: ["aarav", "riya", "kabir", "meera"] },
  { name: "core-team", type: "private", members: ["aarav", "riya", "kabir"] },
];

// Meera last opened these channels this many hours ago, so she sees unread badges and
// mentions when she logs in. Everybody else has read everything.
export const MEERA_LAST_READ = { frontend: 28, placements: 29, "dm:riya": 30 };

export const CONVERSATIONS = {
  general: [
    {
      ago: 150,
      messages: [
        ["aarav", "Welcome to the JECRC Dev Club workspace everyone! 🎉 We're moving here from the WhatsApp group. #general is for announcements, #frontend and #backend for the website project, #placements for interview prep.", { react: { "🎉": ["riya", "kabir", "meera"] } }],
        ["riya", "Finally! No more scrolling past 200 good morning messages 😅", { react: { "😂": ["kabir", "aarav"] } }],
        ["kabir", "Love that there are threads here. Our tech discussions were impossible to follow on WhatsApp."],
        ["meera", "Hi all, I'm Meera from 2nd year CSE. Joined the club last week, excited to help with design and the website 🙂", {
          react: { "👋": ["aarav", "riya", "kabir"] },
          replies: [
            ["aarav", "Welcome Meera! You'll be working with @RiyaSharma on the frontend, she'll get you set up."],
            ["riya", "Yes! Let's pair on Thursday after classes, I'll walk you through the repo."],
            ["meera", "Sounds great, see you Thursday!"],
          ],
        }],
        ["aarav", "Two big things this month: 1) Code Sprint, our 24-hour hackathon, and 2) launching the new club website with event registration."],
      ],
    },
    {
      ago: 128,
      messages: [
        ["aarav", "Code Sprint update: the college approved the seminar hall in Block C for the hackathon. We expect around 120 participants.", { react: { "🔥": ["riya", "kabir", "meera"] } }],
        ["kabir", "120 is a lot. Do we have enough power sockets? Last year half the teams were fighting over extension boards.", {
          replies: [
            ["aarav", "Good point, I'll ask the maintenance office for 30 extension boards."],
            ["meera", "I can make a floor plan with the team tables near the walls so everyone gets a socket."],
            ["kabir", "Perfect, that solves it."],
          ],
        }],
        ["riya", "We need sponsors for the prizes. Should we reach out to the startups that came for the tech fest?"],
        ["aarav", "Yes. I'll draft a sponsorship deck tonight and share it here."],
        ["meera", "If you want, I can design the deck in Figma. Just send me the content."],
        ["aarav", "That would be amazing @MeeraNair, thanks!", { react: { "❤️": ["meera"] } }],
      ],
    },
    {
      ago: 100,
      messages: [
        ["aarav", "Important: the deadline to submit the hackathon proposal to the dean's office is this Friday at 5 PM. After that they won't allocate any budget.", {
          react: { "👀": ["riya", "kabir"] },
          replies: [
            ["riya", "What all goes in the proposal?"],
            ["aarav", "Event plan, budget estimate, judges list and a schedule. I have most of it, I just need the budget numbers from @KabirKhan."],
            ["kabir", "I'll send the budget sheet by Wednesday night."],
          ],
        }],
        ["meera", "Sponsorship deck first draft is ready! Uploaded it to the club drive under Code Sprint → Sponsors.", { react: { "🙌": ["aarav", "riya"] } }],
        ["riya", "The deck looks really clean Meera, the timeline slide especially 👌"],
        ["kabir", "Small thing: the prize pool slide says ₹50,000 but we agreed on ₹40,000 in the last meeting."],
        ["meera", "Oops, fixed it. Thanks Kabir!"],
      ],
    },
    {
      ago: 75,
      messages: [
        ["aarav", "Proposal submitted to the dean's office ✅ They'll reply by Monday.", { react: { "🎉": ["riya", "kabir", "meera"] } }],
        ["riya", "Let's goooo"],
        ["kabir", "Who's judging this year? Last year the judges left before the final demos."],
        ["aarav", "Dr. Gupta from the CSE department confirmed. I'm also asking two alumni who work at Razorpay and Zomato."],
        ["meera", "Should the hackathon have a theme or stay open?"],
        ["riya", "Open innovation plus a special prize for anything that helps students on campus? That way people still have some direction."],
        ["aarav", "I like that. Let's put it to a vote at Saturday's meeting.", { react: { "👍": ["riya", "kabir", "meera"] } }],
      ],
    },
    {
      ago: 52,
      messages: [
        ["riya", "Volunteer sign-ups for Code Sprint are open. We need people for the registration desk, food, tech support and the night shift."],
        ["kabir", "I'll take tech support. Someone has to fix the Wi-Fi at 3 AM 😅", { react: { "😂": ["riya", "meera"] } }],
        ["meera", "Registration desk for me!"],
        ["aarav", "Thanks! I'll make a shift sheet so nobody is stuck there for all 24 hours."],
        ["riya", "Can we get a separate quiet room for people who want to nap?"],
        ["aarav", "Asked the hostel warden: Room 112 next to the seminar hall is ours for the night.", { react: { "🙏": ["riya", "kabir"] } }],
      ],
    },
    {
      ago: 30,
      messages: [
        ["aarav", "Reminder: club meeting tomorrow at 4 PM in Lab 204. Agenda: hackathon theme vote, website launch date, volunteer roles."],
        ["kabir", "I'll be 10 minutes late, I have a lab viva till 4."],
        ["riya", "Can we also discuss the T-shirt design? The vendor needs the order by next Tuesday."],
        ["meera", "I made three T-shirt designs, will bring them to the meeting 👕", { react: { "😍": ["riya"], "🔥": ["aarav"] } }],
        ["aarav", "Perfect. @MeeraNair please also bring the floor plan for the seminar hall."],
      ],
    },
    {
      ago: 6,
      messages: [
        ["aarav", "Meeting notes: the theme is Open Innovation with a 'Campus Life' special prize. The website launches next Monday. Kabir handles registrations, Riya the frontend, Meera design and the T-shirts.", { react: { "👍": ["riya", "kabir", "meera"] } }],
        ["riya", "T-shirt vote result: design 2 (the navy one) won 🎉"],
        ["kabir", "The dean's office replied: budget approved! ₹40,000 prize pool plus snacks for all 24 hours.", { react: { "🎉": ["aarav", "riya", "meera"] } }],
        ["aarav", "Huge. Thanks everyone, this is shaping up really well."],
      ],
    },
  ],

  frontend: [
    {
      ago: 145,
      messages: [
        ["riya", "Starting the club website frontend today. Stack: React + Vite + Tailwind, deployed on Vercel."],
        ["aarav", "Sounds good. Keep it simple, we need it live before registrations open."],
        ["riya", "The repo is up on GitHub. I've added @MeeraNair and @AaravMehta as collaborators."],
        ["meera", "Got the invite! Do I need to install anything special?"],
        ["riya", "Just Node 22 and VS Code. Then npm install and npm run dev. Ping me if anything breaks.", {
          replies: [
            ["meera", "npm install printed a bunch of warnings about deprecated packages, is that normal?"],
            ["riya", "Yeah, those warnings are harmless. Only worry if it says ERR!"],
            ["meera", "Got it running on localhost:5173 🎉"],
          ],
        }],
      ],
    },
    {
      ago: 120,
      messages: [
        ["meera", "Shared the Figma file for the homepage. Navy and electric blue to match the club logo."],
        ["riya", "This looks so good. Can we keep the hero section shorter on mobile though? It takes up the whole screen."],
        ["meera", "Sure, I'll make a mobile version with a smaller illustration."],
        ["aarav", "Can the events page show past events with photos? Sponsors like seeing that."],
        ["riya", "Yes, I'll make an events grid. Meera, can you collect photos from last year's tech fest?"],
        ["meera", "On it, I'll ask the photography club for them."],
      ],
    },
    {
      ago: 96,
      messages: [
        ["riya", "Navbar and footer are done and merged. Next up: the events page."],
        ["meera", "I'm trying the Tailwind dark mode classes but the toggle doesn't change anything 🤔", {
          replies: [
            ["riya", "Tailwind v4 needs the dark variant configured. Did you add @custom-variant dark in index.css?"],
            ["meera", "That was it! Works now. Thank you!"],
            ["riya", "No worries, it trips everyone up the first time."],
          ],
        }],
        ["riya", "PSA: please don't push directly to main. Create a branch and open a pull request, I'll review it.", { react: { "👍": ["meera", "aarav"] } }],
        ["meera", "Opened my first PR for the footer social icons 😬"],
        ["riya", "Reviewed! Just two small comments, otherwise it looks great.", { react: { "🙌": ["meera"] } }],
      ],
    },
    {
      ago: 70,
      messages: [
        ["riya", "The registration form is ready on the frontend. It posts to /api/registrations, waiting for Kabir's API."],
        ["aarav", "Can we add fields for team name and team size (2 to 4)?"],
        ["riya", "Added. Also validating the college email, so only JECRC students can register."],
        ["meera", "Should the form show a confirmation screen after submitting? Right now it just clears."],
        ["riya", "Good catch. Let's do a success page with the event details and an 'Add to calendar' button."],
      ],
    },
    {
      ago: 26,
      messages: [
        ["riya", "The Lighthouse score on mobile is 62, mostly because the hero images are huge. @MeeraNair can you export them as WebP under 200 KB?"],
        ["aarav", "Also, the events page takes 4 seconds to load on college Wi-Fi."],
        ["riya", "I'll lazy-load the event photos, that should fix most of it."],
        ["riya", "Done, lazy loading is merged. The mobile score is now 81.", { react: { "🔥": ["aarav"] } }],
      ],
    },
    {
      ago: 4,
      messages: [
        ["riya", "Website launch checklist: 1) WebP images 2) favicon 3) meta tags for WhatsApp link previews 4) a 404 page. @MeeraNair can you take 1 and 2?"],
        ["aarav", "I'll write the copy for the About page tonight."],
        ["riya", "The Vercel preview link for the latest build is in the PR description, please test it on your phones 📱"],
        ["aarav", "Tested on my phone: the menu button overlaps the logo on small screens.", {
          replies: [
            ["riya", "Fixed, can you check again?"],
            ["aarav", "Looks good now 👍"],
          ],
        }],
      ],
    },
  ],

  backend: [
    {
      ago: 144,
      messages: [
        ["kabir", "Backend plan for the website: Node + Express + MongoDB Atlas, deployed on Render. Endpoints for events, registrations and admin login."],
        ["aarav", "Why not just use Google Forms for registrations like last year?"],
        ["kabir", "We need to block duplicate registrations, cap team sizes and send confirmation emails. Google Forms can't do that properly.", {
          replies: [
            ["aarav", "Fair enough. Let's do it properly then."],
            ["riya", "Plus we can show live registration counts on the website 👀"],
          ],
        }],
        ["kabir", "I created the Atlas cluster. The free M0 tier should be plenty for a few hundred registrations."],
        ["riya", "Can you share the API base URL once it's deployed, so I can put it in the Vercel environment variables?"],
        ["kabir", "Yep, will post it here."],
      ],
    },
    {
      ago: 118,
      messages: [
        ["kabir", "Schema for registrations: teamName, members (2 to 4, each with name, email and roll number), track, createdAt. Emails must be unique across all teams."],
        ["riya", "Should one person be allowed in two teams?"],
        ["kabir", "No. I'll add a unique index on member emails so the database rejects it."],
        ["aarav", "Also store a short registration code we can check at the check-in desk."],
        ["kabir", "Good idea: 6 characters, generated with crypto so nobody can guess them."],
      ],
    },
    {
      ago: 95,
      messages: [
        ["kabir", "POST /api/registrations is done. Tested it with Thunder Client, validation errors come back as 400s.", { react: { "🔥": ["riya"] } }],
        ["riya", "Hooked up the form, works locally! I'm getting a CORS error from the Vercel preview though.", {
          replies: [
            ["kabir", "Ah, I only allowed localhost. Adding the Vercel URL to CLIENT_URL on Render now."],
            ["kabir", "Done, try again?"],
            ["riya", "Works now 🎉 thanks!"],
          ],
        }],
        ["aarav", "What happens if two people submit the same team name at the same time?"],
        ["kabir", "The unique index handles it. The second one gets a 409 with a clear message."],
      ],
    },
    {
      ago: 72,
      messages: [
        ["kabir", "Render's free tier sleeps after 15 minutes, so the first request takes almost a minute. Not great for registration day."],
        ["aarav", "Any free fix?"],
        ["kabir", "We can ping /health every 10 minutes with a cron job on registration day. Or show a 'waking up the server' loader on the frontend."],
        ["riya", "I'll add the loader anyway, it's a better experience."],
        ["aarav", "Let's do both.", { react: { "👍": ["kabir", "riya"] } }],
      ],
    },
    {
      ago: 48,
      messages: [
        ["riya", "Is there a way to see how many teams have registered so far without opening Atlas?"],
        ["kabir", "I'll add GET /api/registrations/count. It's public and cached for a minute."],
        ["aarav", "Nice, we can show the counter on the homepage."],
        ["kabir", "Deployed. 37 teams so far 🚀", { react: { "🚀": ["aarav", "riya"] } }],
        ["riya", "The counter is live on the homepage!"],
      ],
    },
    {
      ago: 28,
      messages: [
        ["kabir", "The server went down last night with 502 errors for about 20 minutes. The logs show MongoDB connection timeouts.", {
          react: { "😬": ["aarav", "riya"] },
          replies: [
            ["aarav", "Was it Atlas or Render?"],
            ["kabir", "Atlas. The IP access list only had Render's old IPs. Switched to 0.0.0.0/0 with a strong password for now."],
            ["riya", "Can we get an alert next time instead of hearing it from users?"],
            ["kabir", "I'll set up a free uptime monitor that emails us."],
          ],
        }],
        ["kabir", "Confirmation emails work now through Gmail SMTP with an app password. Each team gets its registration code.", { react: { "🙌": ["aarav", "riya"] } }],
        ["riya", "Can we also send a reminder email the day before the hackathon?"],
        ["kabir", "Sure, I'll write a small script we run manually that evening."],
      ],
    },
    {
      ago: 5,
      messages: [
        ["kabir", "Admin dashboard API is ready: GET /api/admin/registrations with search, plus a CSV export for the check-in desk."],
        ["aarav", "Protect it properly, only the core team should see student emails."],
        ["kabir", "JWT login for admins only, and the route checks the role. Passwords are hashed with bcrypt.", { react: { "👍": ["aarav"] } }],
        ["riya", "The dashboard UI will be done by tomorrow evening."],
      ],
    },
  ],

  placements: [
    {
      ago: 148,
      messages: [
        ["aarav", "Starting this channel for placement and internship prep. Share OA experiences, resources and referrals here."],
        ["kabir", "Amazon SDE intern OA results are out, I cleared it! Interviews next week 😬", {
          react: { "🎉": ["aarav", "riya", "meera"] },
          replies: [
            ["riya", "Congrats Kabir!! 🎉"],
            ["aarav", "Amazing! Want to do a mock interview this weekend?"],
            ["kabir", "Yes please, Saturday morning works."],
          ],
        }],
        ["meera", "What did the OA have? I'm applying for internships next semester."],
        ["kabir", "Two coding questions, one sliding window and one graph BFS, plus a work-style survey. 90 minutes in total."],
        ["riya", "Sliding window and BFS show up everywhere. Striver's SDE sheet covers both well."],
      ],
    },
    {
      ago: 124,
      messages: [
        ["riya", "TCS Digital registration closes on Sunday night. Eligibility is 7 CGPA and no active backlogs."],
        ["meera", "Is TCS Digital different from TCS Ninja?"],
        ["riya", "Digital is the higher package, around 7 LPA. The test is harder, with advanced coding questions."],
        ["aarav", "Everyone eligible, please register. It's a good backup offer."],
      ],
    },
    {
      ago: 98,
      messages: [
        ["aarav", "Resume review session on Thursday at 5 PM in Lab 204. Bring a printed copy or share the PDF here."],
        ["meera", "Should a 2nd year resume be one page?"],
        ["aarav", "Definitely one page. Projects first, then skills, then achievements. Skip the career objective paragraph.", {
          replies: [
            ["meera", "What if I don't have any internships yet?"],
            ["aarav", "Projects matter more at your stage. The club website counts! Add it with the live link."],
            ["meera", "Oh nice, I didn't think of that 😄"],
          ],
        }],
        ["kabir", "Pro tip: put numbers in your project bullets. 'Handles 500 registrations' reads better than 'built a registration system'.", { react: { "💯": ["aarav", "meera"] } }],
      ],
    },
    {
      ago: 74,
      messages: [
        ["kabir", "The mock interview with Aarav was super helpful. Got asked to design an LRU cache and completely blanked on the doubly linked list part."],
        ["aarav", "You got the hashmap part fast though. Practice designing it on paper once or twice and you'll be fine."],
        ["riya", "LeetCode 146. Do it three times this week, seriously."],
        ["meera", "Can I join the next mock interview just to watch? I want to see what it's like."],
        ["aarav", "Of course, observers are welcome."],
      ],
    },
    {
      ago: 27,
      messages: [
        ["kabir", "Amazon interview round 1 done! A DSA question on merging intervals, plus behavioural questions about a project I'm proud of. Talked about the club website backend 😄", { react: { "🔥": ["aarav", "riya"] } }],
        ["riya", "How was the behavioural part? I always overthink those."],
        ["kabir", "Use the STAR format: situation, task, action, result. Keep 3 stories ready and adapt them to the question."],
        ["aarav", "@MeeraNair this one is worth saving for later, the STAR format works for every company."],
      ],
    },
    {
      ago: 3,
      messages: [
        ["riya", "Microsoft Engage mentorship applications are open for 2nd and 3rd years. The deadline is next Wednesday. @MeeraNair you should apply!", { react: { "👍": ["kabir"] } }],
        ["aarav", "Strongly agree. The club website and the hackathon work make a good application."],
        ["kabir", "Round 2 is scheduled for Monday. Wish me luck 🤞", { react: { "🤞": ["aarav", "riya"] } }],
      ],
    },
  ],

  "core-team": [
    {
      ago: 110,
      messages: [
        ["aarav", "Private channel for core team stuff: budget, sponsor contacts and volunteer issues."],
        ["kabir", "Budget sheet v2 is ready. We're ₹6,000 short if we want hoodies for the volunteers."],
        ["riya", "Let's skip the hoodies, T-shirts for everyone are enough."],
        ["aarav", "Agreed. I'll also ask the Razorpay alum if they can sponsor the food."],
      ],
    },
    {
      ago: 50,
      messages: [
        ["aarav", "The Razorpay alum said yes to sponsoring dinner on the hackathon night 🎉", { react: { "🎉": ["riya", "kabir"] } }],
        ["kabir", "That saves almost ₹15,000. We could increase the prize pool a bit."],
        ["riya", "Or keep it as a buffer, something always goes wrong on event day."],
        ["aarav", "Buffer it is. Let's not announce any changes yet."],
      ],
    },
    {
      ago: 10,
      messages: [
        ["aarav", "Thinking of making Meera the design lead next semester. Thoughts?"],
        ["riya", "100%. She's already done the deck, the website design and the T-shirts."],
        ["kabir", "Agreed, she's been super reliable."],
      ],
    },
  ],
};

// One DM per pair of people. The key is "userKey:userKey".
export const DMS = {
  "riya:meera": [
    {
      ago: 47,
      messages: [
        ["riya", "Hey! How's the homepage design coming along?"],
        ["meera", "Almost done, I'm just stuck on the hero illustration."],
        ["riya", "Try unDraw. Their illustrations are free and you can change the colours to match our palette."],
        ["meera", "Perfect, thanks!"],
      ],
    },
    {
      ago: 2,
      messages: [
        ["riya", "Hey Meera, can you send me the WebP images whenever they're ready? I want to merge the launch PR tonight."],
        ["riya", "Also, great job on the T-shirt design, everyone loved it 💙"],
      ],
    },
  ],
  "aarav:kabir": [
    {
      ago: 60,
      messages: [
        ["aarav", "Hey, are you free for the mock interview on Saturday at 10 AM?"],
        ["kabir", "Yes! Library discussion room?"],
        ["aarav", "Booked room 3 👍"],
      ],
    },
    {
      ago: 12,
      messages: [
        ["kabir", "Can you review my registration API PR when you get time?"],
        ["aarav", "On it, I'll finish it tonight."],
      ],
    },
  ],
  "aarav:meera": [
    {
      ago: 90,
      messages: [
        ["aarav", "Hi Meera, thanks for jumping in on the sponsorship deck so quickly!"],
        ["meera", "Happy to help! Let me know if you need anything else designed."],
        ["aarav", "Will do. And feel free to ask anything in #general, no question is too small 🙂"],
      ],
    },
  ],
};
