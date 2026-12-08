// Slash commands (socket event command:run). Answers that only the user should see go out as
// ephemeral messages from Cirqo Bot (services/bot.js); polls, topics and /shrug become real messages.
import Channel from "../models/Channel.js";
import Reminder from "../models/Reminder.js";
import Workspace from "../models/Workspace.js";
import HttpError from "../utils/HttpError.js";
import { asText } from "../utils/validate.js";
import { getJoinedChannel } from "./access.js";
import { ask } from "./ai.js";
import { sendEphemeral } from "./bot.js";
import { audienceRooms } from "./channels.js";
import { createMessage } from "./messages.js";
import { emitTo } from "./realtime.js";
import { findVisibleChannels, keywordSearch, semanticSearch } from "./search.js";
import { aiChannelName, summarizeChannel } from "./summaries.js";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const MAX_REMINDER_MINUTES = 7 * 24 * 60; // 7 days
const MAX_PENDING_REMINDERS = 25;
const MAX_TOPIC = 250;
const ASK_CONTEXT = 8; // messages given to the AI for /ask
const AI_COMMANDS_PER_MINUTE = 10;
const SHRUG = "¯\\_(ツ)_/¯";

const HELP = `Here's what I can do:
/help: show this list
/summarize: a Catch me up summary of the last 24 hours, only for you
/ask <question>: answer a question from this workspace's messages
/poll "Question" "Option 1" "Option 2": start a poll (2 to 6 options)
/remind me in 20 minutes <text>, or /remind me at 17:30 <text>: I'll send you a DM
/topic <text>: set the channel topic (/topic clear removes it)
/shrug <text>: add ${SHRUG}
/meet google, /meet teams: start a video meeting`;

// The text after the command name is `args`. reply() sends an ephemeral message to the user.
const COMMANDS = {
  help: ({ reply }) => reply(HELP),
  summarize: runSummarize,
  ask: runAsk,
  poll: runPoll,
  remind: runRemind,
  topic: runTopic,
  shrug: ({ user, channel, args }) =>
    createMessage({ sender: user, channelId: channel._id.toString(), text: args ? `${args} ${SHRUG}` : SHRUG }),
  // The browser opens Google's sign-in popup, so the client handles "/meet google" and "/meet teams" itself.
  meet: ({ reply }) => reply("Use the Meet button at the top of the channel, or type /meet google or /meet teams."),
};

// user = { _id, name, avatar }. utcOffset = the browser's offset from UTC in minutes (for /remind me at).
export async function runCommand({ user, channelId, text, utcOffset }) {
  const input = asText(text).trim();
  if (!input.startsWith("/")) throw new HttpError(400, "A command starts with /");
  if (input.length > 4000) throw new HttpError(400, "That command is too long");

  const channel = await getJoinedChannel(channelId, user._id);
  const [, name, args] = input.match(/^\/(\S*)\s*([\s\S]*)$/);
  const reply = (answer, options) => sendEphemeral(user._id, channel._id, answer, options);

  // Object.hasOwn: "/constructor" must not find a function that every object has.
  const command = Object.hasOwn(COMMANDS, name.toLowerCase()) ? COMMANDS[name.toLowerCase()] : null;
  if (!command) {
    reply(`Unknown command /${name}. Try /help.\nTo send a message that starts with "/", put a space in front of it.`);
    return;
  }
  await command({ user, channel, args: args.trim(), utcOffset, reply });
}

// ---------- AI commands ----------

// Gemini's free tier is small, so one person can't use it up with a stream of commands.
const aiUses = new Map(); // userId → times of their AI commands in the last minute

function useAiQuota(userId) {
  const now = Date.now();
  const recent = (aiUses.get(userId) || []).filter((time) => now - time < MINUTE);
  if (recent.length >= AI_COMMANDS_PER_MINUTE) {
    throw new HttpError(429, "You're using AI commands very fast. Please wait a minute");
  }
  aiUses.set(userId, [...recent, now]);
}

// Shows "thinking…" at once, then replaces it with the answer. The ack doesn't wait for Gemini,
// which can take several seconds.
function answerLater(reply, thinking, work) {
  const id = reply(thinking, { pending: true });
  work()
    .then((answer) => reply(answer, { id }))
    .catch((err) => {
      // Our HttpErrors are written for people ("The AI service is not reachable…"). Others are not.
      if (!(err instanceof HttpError)) console.error("AI command failed:", err);
      const reason = err instanceof HttpError ? err.message : "Something went wrong";
      reply(`Sorry, I couldn't do that. ${reason}.`, { id });
    });
}

function runSummarize({ user, channel, reply }) {
  useAiQuota(user._id);
  answerLater(reply, "Reading the last 24 hours…", async () => {
    const { summary, count } = await summarizeChannel(channel, new Date(Date.now() - DAY));
    if (count === 0) return summary;
    const title = aiChannelName(channel).replace("a direct message", "this conversation");
    return `Catch me up: the last 24 hours in ${title} (${count} ${count === 1 ? "message" : "messages"})\n${summary}`;
  });
}

function runAsk({ user, channel, args, reply }) {
  if (!args) return reply("Ask me something, e.g. /ask when is the project submission?");
  if (args.length > 500) return reply("Please keep the question under 500 characters.");
  useAiQuota(user._id);
  answerLater(reply, "Searching this workspace…", () => answerQuestion(user, channel, args));
}

// Finds the messages that fit the question best (only ones the user may read) and lets the AI
// answer from them.
async function answerQuestion(user, channel, question) {
  const workspace = await Workspace.findById(channel.workspaceId);
  const visible = await findVisibleChannels(workspace, user._id);

  // Both searches run together. Meaning-based search finds other wordings ("deadline" → "due Friday"),
  // keyword search finds the exact words it sometimes ranks too low ("registrations" → "Kabir handles
  // registrations"). A little less strict than search: the AI itself ignores messages that don't fit.
  const [bySense, byWords] = await Promise.all([
    semanticSearch(question, visible, { limit: ASK_CONTEXT, minScore: 0.7 }).catch((err) => {
      console.error("/ask: semantic search failed, using keyword search only:", err.message);
      return [];
    }),
    keywordSearch(question, visible),
  ]);
  const found = mergeResults(bySense, byWords, ASK_CONTEXT);

  const messages = found
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map((result) => {
      const id = result.channelId.toString();
      return {
        sender: result.sender.name,
        text: result.text,
        time: new Date(result.createdAt).toISOString().slice(0, 16).replace("T", " ") + " UTC",
        channel: visible.dmIds.has(id) ? `DM with ${result.channelName}` : `#${result.channelName}`,
      };
    });
  return ask(question, user.name, messages);
}

// Takes the best of each list in turn (1st by meaning, 1st by words, 2nd by meaning, …),
// skipping messages already taken, until there are `max`.
function mergeResults(first, second, max) {
  const merged = new Map();
  for (let i = 0; i < Math.max(first.length, second.length) && merged.size < max; i++) {
    for (const result of [first[i], second[i]]) {
      if (result && merged.size < max) merged.set(result._id.toString(), result);
    }
  }
  return [...merged.values()];
}

// ---------- /poll "Question" "A" "B" ----------

const POLL_USAGE = 'Write it like this: /poll "Where do we meet?" "Library" "Canteen" (2 to 6 options).';

async function runPoll({ user, channel, args, reply }) {
  // Phones often type “curly” quotes, so those count too.
  const parts = [...args.matchAll(/["“”]([^"“”]*)["“”]/g)].map((match) => match[1].trim().replace(/\s+/g, " "));
  const [question, ...options] = parts;

  if (!question || options.length < 2 || options.length > 6 || options.some((option) => !option)) {
    return reply(POLL_USAGE);
  }
  if (question.length > 200 || options.some((option) => option.length > 100)) {
    return reply("The question can have at most 200 characters, each option at most 100.");
  }
  if (new Set(options.map((option) => option.toLowerCase())).size < options.length) {
    return reply("Two options are the same. Make each option different.");
  }

  // The text holds the whole poll, so search, Catch me up and moderation understand it.
  const text = `Poll: ${question}\n${options.map((option, i) => `${i + 1}. ${option}`).join("\n")}`;
  await createMessage({
    sender: user,
    channelId: channel._id.toString(),
    text,
    type: "poll",
    poll: { options: options.map((option) => ({ text: option, userIds: [] })) },
  });
}

// ---------- /remind me in 20 minutes … | /remind me at 17:30 … ----------

const REMIND_USAGE = "Write it like this: /remind me in 20 minutes submit the report, or /remind me at 17:30 call Riya.";
const REMIND_IN = /^me\s+in\s+(\d{1,5})\s*(m|mins?|minutes?|h|hrs?|hours?)\s+([\s\S]+)$/i;
const REMIND_AT = /^me\s+at\s+(\d{1,2})[:.](\d{2})\s*(am|pm)?\s+([\s\S]+)$/i;

async function runRemind({ user, channel, args, reply, utcOffset }) {
  const offset = Number.isInteger(utcOffset) && Math.abs(utcOffset) <= 14 * 60 ? utcOffset : 0;
  const due = parseReminder(args, offset);
  if (!due) return reply(REMIND_USAGE);
  if (due.error) return reply(due.error);

  const text = due.text.trim().replace(/\s+/g, " ");
  if (text.length > 500) return reply("A reminder can have at most 500 characters.");

  const pending = await Reminder.countDocuments({ userId: user._id, status: "pending" });
  if (pending >= MAX_PENDING_REMINDERS) {
    return reply(`You already have ${MAX_PENDING_REMINDERS} reminders waiting. Wait until some are sent.`);
  }

  await Reminder.create({ userId: user._id, workspaceId: channel.workspaceId, channelId: channel._id, text, dueAt: due.at });

  // "17:30" in the user's own time zone.
  const clock = new Date(due.at.getTime() + offset * MINUTE).toISOString().slice(11, 16);
  const minutes = Math.round((due.at - Date.now()) / MINUTE);
  const wait = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  reply(`Got it. I'll remind you at ${clock} (in ${wait}): ${text}`);
}

// Returns { at: Date, text }, { error } or null (when the format doesn't match at all).
function parseReminder(args, offset) {
  const inMatch = args.match(REMIND_IN);
  if (inMatch) {
    const [, amount, unit, text] = inMatch;
    const minutes = Number(amount) * (unit.toLowerCase().startsWith("h") ? 60 : 1);
    if (minutes < 1 || minutes > MAX_REMINDER_MINUTES) return { error: "Pick a time between 1 minute and 7 days." };
    return { at: new Date(Date.now() + minutes * MINUTE), text };
  }

  const atMatch = args.match(REMIND_AT);
  if (atMatch) {
    const [, hourText, minuteText, ampm, text] = atMatch;
    let hour = Number(hourText);
    const minute = Number(minuteText);
    if (ampm && (hour < 1 || hour > 12)) return { error: "With am or pm, the hour must be 1 to 12." };
    if (ampm) hour = (hour % 12) + (ampm.toLowerCase() === "pm" ? 12 : 0);
    if (hour > 23 || minute > 59) return { error: "That is not a time. Use 24-hour time like 17:30, or 5:30 pm." };

    // "Now" as the user's wall clock, then today at HH:MM on that clock, back to real time.
    // If that time has already passed today, it means tomorrow.
    const local = new Date(Date.now() + offset * MINUTE);
    let at = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), hour, minute) - offset * MINUTE;
    if (at <= Date.now()) at += DAY;
    return { at: new Date(at), text };
  }
  return null;
}

// ---------- /topic ----------

async function runTopic({ user, channel, args, reply }) {
  if (!args) {
    const current = channel.topic ? `The topic is: ${channel.topic}` : "This conversation has no topic yet.";
    return reply(`${current}\nChange it with /topic <text>, or remove it with /topic clear.`);
  }
  const topic = args.toLowerCase() === "clear" ? "" : args.replace(/\s+/g, " ");
  if (topic.length > MAX_TOPIC) return reply(`A topic can have at most ${MAX_TOPIC} characters.`);

  // The message goes first: if the toxicity filter blocks it, the topic doesn't change either.
  const text = topic ? `changed the topic to: ${topic}` : "removed the topic";
  await createMessage({ sender: user, channelId: channel._id.toString(), text, type: "system" });
  await Channel.updateOne({ _id: channel._id }, { $set: { topic } });
  emitTo(audienceRooms(channel), "channel:updated", { channelId: channel._id, topic });
}
