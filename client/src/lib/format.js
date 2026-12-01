import { differenceInMinutes, format, isSameDay, isSameYear, isToday, isYesterday } from "date-fns";

const GROUP_MINUTES = 5;

// "9:02 am"
export function formatTime(date) {
  return format(new Date(date), "h:mm aaa");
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
    differenceInMinutes(new Date(message.createdAt), new Date(previous.createdAt)) < GROUP_MINUTES
  );
}
