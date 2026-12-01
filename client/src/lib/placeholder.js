// Sample data so the app shell has something to show in Phase 1.
// Phase 2 replaces all of this with real data from the API, then this file is deleted.

export const workspaces = [
  { _id: "w1", name: "JECRC Dev Club" },
  { _id: "w2", name: "Major Project" },
];

export const channels = [
  { _id: "c1", name: "general", type: "public", unreadCount: 0 },
  { _id: "c2", name: "frontend", type: "public", unreadCount: 4 },
  { _id: "c3", name: "backend", type: "public", unreadCount: 0 },
  { _id: "c4", name: "placements", type: "private", unreadCount: 12 },
];

export const directMessages = [
  { _id: "d1", name: "Riya Sharma", online: true, unreadCount: 1 },
  { _id: "d2", name: "Kabir Khan", online: false, unreadCount: 0 },
];

// Keys are channel ids.
export const messages = {
  c1: [
    { _id: "m1", sender: "Aarav Mehta", time: "9:02 am", text: "Welcome to the club workspace. Introduce yourself here." },
    { _id: "m2", sender: "Riya Sharma", time: "9:10 am", text: "Riya, third year. I'm working on the API." },
    { _id: "m3", sender: "Kabir Khan", time: "9:14 am", text: "Kabir. Uploads, and whatever breaks after I touch it." },
  ],
  c2: [
    { _id: "m4", sender: "Meera Joshi", time: "11:20 am", text: "The sidebar is too wide on my laptop. Can we try 16rem?" },
    { _id: "m5", sender: "Aarav Mehta", time: "11:24 am", text: "Sure, pushing it in a few minutes." },
  ],
  c3: [{ _id: "m6", sender: "Riya Sharma", time: "10:45 am", text: "Auth routes are ready. Register, login and me." }],
  c4: [{ _id: "m7", sender: "Meera Joshi", time: "4:30 pm", text: "The company talk starts at 5 in the seminar hall." }],
  d1: [{ _id: "m8", sender: "Riya Sharma", time: "2:05 pm", text: "Are you free to review my PR today?" }],
  d2: [],
};
