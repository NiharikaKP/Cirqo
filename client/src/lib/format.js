import { differenceInMinutes, format, isSameDay, isSameYear, isToday, isYesterday } from "date-fns";

const GROUP_MINUTES = 5;

// "9:02 am"
export function formatTime(date) {
  return format(new Date(date), "h:mm aaa");
}

// "842 B", "12 KB", "3.4 MB"
export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// A DM has no name of its own: it is called like the other person.
export function channelTitle(channel) {
  return channel.type === "dm" ? channel.otherUser.name : channel.name;
}

// Text of a date divider: "Today", "Yesterday", "Monday, 30 November"
export function formatDay(value) {
  const date = new Date(value);
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, isSameYear(date, new Date()) ? "EEEE, d MMMM" : "EEEE, d MMMM yyyy");
}

export function startsNewDay(message, previous) {
  return !previous || !isSameDay(new Date(message.createdAt), new Date(previous.createdAt));
}

// Messages sent by the same person within a few minutes share one name and avatar.
export function continuesGroup(message, previous) {
  return (
    !startsNewDay(message, previous) &&
    message.senderId?._id === previous.senderId?._id &&
    message.botName === previous.botName && // two webhooks both post as Cirqo Bot
    message.type !== "system" &&
    previous.type !== "system" &&
    differenceInMinutes(new Date(message.createdAt), new Date(previous.createdAt)) < GROUP_MINUTES
  );
}
