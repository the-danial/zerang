import { PrismaClient } from "@prisma/client";
import { discoverCycles } from "../src/lib/services/matching.service";
import { lockEscrow, refundEscrow, settleSession, getBalances, LedgerError } from "../src/lib/services/ledger.service";

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany();
  const ali = users.find((u) => u.studentId === "40110001");
  const sara = users.find((u) => u.studentId === "40110002");
  const reza = users.find((u) => u.studentId === "40110003");
  if (!ali || !sara || !reza) throw new Error("seed users missing");

  const cycles = await discoverCycles({ forUserId: ali.id, limit: 10 });
  const golden = cycles.find(
    (c) =>
      c.userIds.includes(ali.id) &&
      c.userIds.includes(sara.id) &&
      c.userIds.includes(reza.id) &&
      c.userIds.length === 3
  );
  console.log(golden ? "PASS cycle discovery (Ali-Sara-Reza)" : "FAIL cycle discovery", cycles.length);

  const skill = await prisma.canonicalSkill.findFirstOrThrow();
  const probe = await prisma.session.create({
    data: {
      providerId: sara.id,
      receiverId: ali.id,
      skillId: skill.id,
      durationUnits: 1,
      tierMultiplier: 1,
      creditAmount: 1,
      startOtp: "111111",
      status: "SCHEDULED",
    },
  });

  const before = await getBalances(ali.id);
  await lockEscrow({
    userId: ali.id,
    sessionId: probe.id,
    amount: 1,
    description: "probe lock",
    idempotencyKey: `probe-lock:${probe.id}`,
  });
  const again = await lockEscrow({
    userId: ali.id,
    sessionId: probe.id,
    amount: 1,
    description: "probe lock",
    idempotencyKey: `probe-lock:${probe.id}`,
  });
  const after = await getBalances(ali.id);
  const lockedOnce = Math.abs(before.available - after.available - 1) < 0.001 && again.alreadyApplied;
  console.log(lockedOnce ? "PASS escrow lock is idempotent" : "FAIL escrow lock", before, after);

  await settleSession({
    sessionId: probe.id,
    providerId: sara.id,
    receiverId: ali.id,
    amount: 1,
  });
  const saraBal = await getBalances(sara.id);
  console.log("settle applied, sara available", saraBal.available);

  const broken = await prisma.session.create({
    data: {
      providerId: reza.id,
      receiverId: sara.id,
      skillId: skill.id,
      durationUnits: 1,
      tierMultiplier: 1,
      creditAmount: 0.5,
      startOtp: "222222",
      status: "SCHEDULED",
    },
  });
  await lockEscrow({
    userId: sara.id,
    sessionId: broken.id,
    amount: 0.5,
    description: "broken",
    idempotencyKey: `probe-broken:${broken.id}`,
  });
  const refund = await refundEscrow({
    sessionId: broken.id,
    userId: sara.id,
    reason: "default",
  });
  const saraAfter = await getBalances(sara.id);
  console.log(refund.amount === 0.5 ? "PASS broken-link refund" : "FAIL refund", refund, saraAfter.escrow);

  let blocked = false;
  try {
    await lockEscrow({
      userId: ali.id,
      sessionId: probe.id,
      amount: 50,
      description: "too much",
      idempotencyKey: `probe-over:${probe.id}`,
    });
  } catch (err) {
    blocked = err instanceof LedgerError;
  }
  console.log(blocked ? "PASS overdraft blocked" : "FAIL overdraft");

  await prisma.ledgerEntry.deleteMany({
    where: {
      OR: [
        { sessionId: { in: [probe.id, broken.id] } },
        { idempotencyKey: { contains: "probe" } },
      ],
    },
  });
  await prisma.session.deleteMany({ where: { id: { in: [probe.id, broken.id] } } });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
