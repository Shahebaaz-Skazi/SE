const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const workers = await prisma.worker.count();
  const users = await prisma.user.count();
  const clients = await prisma.client.count();
  const attendances = await prisma.attendance.count();
  const invoices = await prisma.invoice.count();
  const payrollRuns = await prisma.payrollRun.count();
  const deployments = await prisma.deployment.count();
  const purchaseOrders = await prisma.purchaseOrder.count();
  console.log('REAL DATABASE COUNTS:', JSON.stringify({
    workers,
    users,
    clients,
    deployments,
    purchaseOrders,
    attendances,
    invoices,
    payrollRuns
  }, null, 2));
  await prisma.$disconnect();
}
check();
