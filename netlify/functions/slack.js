const { App, AwsLambdaReceiver } = require("@slack/bolt");
const axios = require("axios");

const receiver = new AwsLambdaReceiver({
  signingSecret: process.env.SLACK_SIGNING_SECRET,
});

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  receiver,
});

app.message(async ({ message, say }) => {
  if (message.bot_id) return;
  const text = (message.text || "").trim().toLowerCase();
  if (text.startsWith("status")) {
    const taskId = text.replace("status", "").trim();
    if (!taskId) { await say("Provide a task ID: status TASK-123"); return; }
    try {
      const resp = await axios.get(
        "https://api.woodelivery.com/v1/tasks/" + taskId,
        { headers: { Authorization: "Bearer " + process.env.WOODELIVERY_API_KEY } }
      );
      const t = resp.data;
      await say(":package: Task " + taskId + " Status: " + (t.status || "Unknown") + " Driver: " + (t.driver_name || "Unassigned"));
    } catch(e) { await say("Could not fetch task " + taskId); }
    return;
  }
  await say("Hi! WooDelivery Task Bot. Send: status TASK_ID");
});

app.event("app_mention", async ({ event, say }) => {
  const text = (event.text || "").replace(/<@[^>]+>/g, "").trim().toLowerCase();
  if (text.startsWith("status")) {
    const taskId = text.replace("status", "").trim();
    if (taskId) {
      try {
        const resp = await axios.get("https://api.woodelivery.com/v1/tasks/" + taskId, { headers: { Authorization: "Bearer " + process.env.WOODELIVERY_API_KEY } });
        await say("Task " + taskId + " Status: " + (resp.data.status || "Unknown"));
        return;
      } catch(e) { await say("Could not fetch task " + taskId); return; }
    }
  }
  await say("Hi <@" + event.user + ">! Use: status TASK_ID");
});

module.exports.handler = async (event, context) => {
  const h = await receiver.start();
  return h(event, context);
};
