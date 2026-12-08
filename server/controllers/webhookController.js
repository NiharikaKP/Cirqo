// Incoming webhooks: an admin creates a secret URL; anything that POSTs { text } to it (a script,
// GitHub Actions, a cron job) posts a message into one channel as a bot.
import { createHash, randomBytes } from "node:crypto";
import Channel from "../models/Channel.js";
import Webhook from "../models/Webhook.js";
import { getAdminWorkspace, getChannel } from "../services/access.js";
import { createBotMessage } from "../services/messages.js";
import HttpError from "../utils/HttpError.js";
import { asId, asText } from "../utils/validate.js";

const MAX_WEBHOOKS = 20; // per workspace

// We only keep the SHA-256 of a token. To check a token we hash it again and look for that hash.
export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

// GET /api/workspaces/:id/webhooks (admins)
export async function listWebhooks(req, res) {
  const workspace = await getAdminWorkspace(req.params.id, req.userId);
  const webhooks = await Webhook.find({ workspaceId: workspace._id })
    .sort({ _id: -1 })
    .populate("channelId", "name")
    .populate("createdBy", "name");
  res.json(webhooks.map(toWebhookView));
}

// POST /api/workspaces/:id/webhooks { channelId, name } (admins) → { webhook, token }
export async function createWebhook(req, res) {
  const workspace = await getAdminWorkspace(req.params.id, req.userId);
  const name = asText(req.body?.name).trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 40) throw new HttpError(400, "The bot name must be 1 to 40 characters");

  // getChannel also checks that this admin can see the channel (private channels: only members).
  const channel = await getChannel(req.body?.channelId, req.userId);
  if (!channel.workspaceId.equals(workspace._id) || channel.type === "dm") {
    throw new HttpError(400, "Pick a channel of this workspace");
  }
  if ((await Webhook.countDocuments({ workspaceId: workspace._id })) >= MAX_WEBHOOKS) {
    throw new HttpError(400, `A workspace can have at most ${MAX_WEBHOOKS} webhooks. Revoke one first`);
  }

  // 24 random bytes = 32 characters that nobody can guess. base64url is safe inside a URL.
  const token = randomBytes(24).toString("base64url");
  const webhook = await Webhook.create({
    workspaceId: workspace._id,
    channelId: channel._id,
    name,
    tokenHash: hashToken(token),
    createdBy: req.userId,
  });
  await webhook.populate([
    { path: "channelId", select: "name" },
    { path: "createdBy", select: "name" },
  ]);

  // The only time the token leaves the server.
  res.status(201).json({ webhook: toWebhookView(webhook), token });
}

// DELETE /api/workspaces/:id/webhooks/:webhookId (admins). The URL stops working at once.
export async function deleteWebhook(req, res) {
  const workspace = await getAdminWorkspace(req.params.id, req.userId);
  const result = await Webhook.deleteOne({ _id: asId(req.params.webhookId, "webhook"), workspaceId: workspace._id });
  if (result.deletedCount === 0) throw new HttpError(404, "Webhook not found");
  res.json({ ok: true });
}

// POST /api/hooks/:token { text } (no login: the token is the password)
export async function receiveWebhook(req, res) {
  const token = asText(req.params.token);
  const webhook = token.length >= 20 && token.length <= 100 ? await Webhook.findOne({ tokenHash: hashToken(token) }) : null;
  if (!webhook) throw new HttpError(401, "This webhook URL is not valid. It may have been revoked");

  const channel = await Channel.findById(webhook.channelId);
  if (!channel) throw new HttpError(404, "The channel of this webhook no longer exists");

  const message = await createBotMessage({ channel, text: req.body?.text, botName: webhook.name });
  await Webhook.updateOne({ _id: webhook._id }, { $set: { lastUsedAt: new Date() } });
  res.status(201).json({ ok: true, messageId: message._id });
}

// What admins see. Never the token or its hash.
function toWebhookView(webhook) {
  const { channelId: channel, createdBy: creator } = webhook;
  return {
    _id: webhook._id,
    name: webhook.name,
    channelId: channel?._id ?? null,
    channelName: channel?.name ?? "deleted channel",
    createdBy: creator ? { _id: creator._id, name: creator.name } : null,
    createdAt: webhook.createdAt,
    lastUsedAt: webhook.lastUsedAt,
  };
}
