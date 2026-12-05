import { closeMariaPool, usesMariaDb } from "@/lib/server/database";
import { processDeliveries } from "@/lib/server/delivery";
import { emailSettings } from "@/lib/server/email-settings";
import { deleteExpiredRateLimits } from "@/lib/server/maria-rate-limit";

async function run() {
  try {
    if (!usesMariaDb() || !emailSettings()) {
      console.error(
        "Configure the Namecheap worker database and SMTP settings.",
      );
      process.exitCode = 1;
      return;
    }
    const result = await processDeliveries(null, 40);
    await deleteExpiredRateLimits();
    if (result.attempted > 0) console.log(JSON.stringify(result));
  } catch {
    console.error(
      "Namecheap delivery worker failed. Check its database settings and schema.",
    );
    process.exitCode = 1;
  } finally {
    await closeMariaPool();
  }
}

void run();
