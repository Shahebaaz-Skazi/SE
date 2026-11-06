import prisma from '../prisma';

type DeploymentForNotification = {
  id: string;
  shift: string;
  startDate: Date;
  worker: { id: string; name: string; phone: string; workerId: string };
  site: { name: string; address: string | null; client: { name: string } };
};

function normalizeWhatsAppPhone(phone: string) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  return digits.length === 10 ? `91${digits}` : digits;
}

function reportingTimeForShift(shift: string) {
  const normalized = String(shift || '').toLowerCase();
  if (normalized.includes('night')) return '08:00 PM';
  if (normalized.includes('morning')) return '07:00 AM';
  if (normalized.includes('evening')) return '02:00 PM';
  return '08:00 AM';
}

function deploymentMessage(deployment: DeploymentForNotification) {
  const reportDate = deployment.startDate.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric',
  });
  const reportingTime = reportingTimeForShift(deployment.shift);
  const location = deployment.site.address || deployment.site.name;
  return [
    `Namaste ${deployment.worker.name},`,
    `Your deployment is confirmed by Sonali Enterprises.`,
    `Client: ${deployment.site.client.name}`,
    `Site: ${deployment.site.name}`,
    `Location: ${location}`,
    `Report date: ${reportDate}`,
    `Reporting time: ${reportingTime}`,
    `Shift: ${deployment.shift || 'General'}`,
    'Please carry your ID and required PPE. Contact your supervisor if you need help reaching the site.',
  ].join('\n');
}

async function deliverMessage(messageId: string) {
  const message = await prisma.whatsAppMessage.findUnique({ where: { id: messageId } });
  if (!message) throw new Error('WhatsApp delivery record not found.');

  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_CLOUD_API_TOKEN;
  const templateName = message.templateName || process.env.WHATSAPP_DEPLOYMENT_TEMPLATE_NAME;
  const languageCode = process.env.WHATSAPP_DEPLOYMENT_TEMPLATE_LANGUAGE || 'en';
  const allowSessionText = process.env.WHATSAPP_ALLOW_SESSION_TEXT === 'true';

  if (!phoneNumberId || !accessToken) {
    return prisma.whatsAppMessage.update({
      where: { id: message.id },
      data: { status: 'QUEUED', errorMessage: 'WhatsApp Cloud API credentials are not configured.' },
    });
  }
  if (!templateName && !allowSessionText) {
    return prisma.whatsAppMessage.update({
      where: { id: message.id },
      data: { status: 'QUEUED', errorMessage: 'Set WHATSAPP_DEPLOYMENT_TEMPLATE_NAME for proactive worker deployment notifications.' },
    });
  }

  const templateParameters = Array.isArray(message.templateParameters) ? message.templateParameters : [];
  const payload = templateName
    ? {
        messaging_product: 'whatsapp', to: message.recipientPhone, type: 'template',
        template: {
          name: templateName, language: { code: languageCode },
          components: templateParameters.length ? [{ type: 'body', parameters: templateParameters.map(value => ({ type: 'text', text: String(value) })) }] : [],
        },
      }
    : { messaging_product: 'whatsapp', to: message.recipientPhone, type: 'text', text: { preview_url: false, body: message.messageBody } };

  try {
    const response = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
      method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    const result: any = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result?.error?.message || `WhatsApp Cloud API returned ${response.status}.`);
    return prisma.whatsAppMessage.update({
      where: { id: message.id },
      data: { status: 'SENT', attempts: { increment: 1 }, sentAt: new Date(), providerMessageId: result?.messages?.[0]?.id || null, errorMessage: null },
    });
  } catch (error: any) {
    return prisma.whatsAppMessage.update({
      where: { id: message.id },
      data: { status: 'FAILED', attempts: { increment: 1 }, errorMessage: error.message || 'WhatsApp delivery failed.' },
    });
  }
}

export async function notifyWorkerOfDeployment(deployment: DeploymentForNotification) {
  const recipientPhone = normalizeWhatsAppPhone(deployment.worker.phone);
  if (!recipientPhone) {
    return prisma.whatsAppMessage.create({
      data: { workerId: deployment.worker.id, deploymentId: deployment.id, eventType: 'DEPLOYMENT_CONFIRMED', recipientPhone: String(deployment.worker.phone || ''), messageBody: deploymentMessage(deployment), status: 'SKIPPED', errorMessage: 'Worker does not have a valid WhatsApp phone number.' },
    });
  }
  const templateParameters = [deployment.worker.name, deployment.site.client.name, deployment.site.name, deployment.site.address || deployment.site.name, deployment.startDate.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }), reportingTimeForShift(deployment.shift), deployment.shift || 'General'];
  const queued = await prisma.whatsAppMessage.create({
    data: { workerId: deployment.worker.id, deploymentId: deployment.id, eventType: 'DEPLOYMENT_CONFIRMED', recipientPhone, messageBody: deploymentMessage(deployment), templateName: process.env.WHATSAPP_DEPLOYMENT_TEMPLATE_NAME || null, templateParameters },
  });
  return deliverMessage(queued.id);
}

export async function retryWhatsAppMessage(messageId: string) {
  return deliverMessage(messageId);
}
