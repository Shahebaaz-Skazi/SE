import prisma from '../prisma';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import app from '../index';
import crypto from 'crypto';

describe('Self-Service Security (Hardening Phase D)', () => {
  let server: any;
  let baseUrl: string;
  let adminToken: string;

  const timestamp = Date.now();
  const worker1Id = `w-sec1-${timestamp}`;
  const worker2Id = `w-sec2-${timestamp}`;
  const client1Id = `c-sec1-${timestamp}`;
  const client2Id = `c-sec2-${timestamp}`;
  const site1Id = `s-sec1-${timestamp}`;
  const site2Id = `s-sec2-${timestamp}`;
  const testMonth = '2026-06';

  beforeAll((done) => {
    adminToken = jwt.sign(
      { id: 'usr-admin-sec', username: 'admin_security', role: Role.OWNER, name: 'Owner Security' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    server = app.listen(0, async () => {
      const port = (server.address() as any).port;
      baseUrl = `http://127.0.0.1:${port}/api`;

      // 1. Setup Clients & Sites
      await prisma.client.create({
        data: {
          id: client1Id,
          name: 'Client Alpha Automotive',
          gstin: '27AAAAA1111A1Z1',
          billingAddress: 'Pune',
          state: 'Maharashtra',
        },
      });

      await prisma.clientSite.create({
        data: {
          id: site1Id,
          clientId: client1Id,
          name: 'Alpha Plant 1',
        },
      });

      await prisma.client.create({
        data: {
          id: client2Id,
          name: 'Client Beta Engineering',
          gstin: '27BBBBB2222B2Z2',
          billingAddress: 'Mumbai',
          state: 'Maharashtra',
        },
      });

      await prisma.clientSite.create({
        data: {
          id: site2Id,
          clientId: client2Id,
          name: 'Beta Plant 1',
        },
      });

      // 2. Setup Workers
      await prisma.worker.create({
        data: {
          id: worker1Id,
          workerId: `EMP-S1-${timestamp}`,
          name: 'Ramesh Pawar',
          phone: '9876543210',
          skillCategory: 'Welder',
          dailyWagePaise: 70000,
          status: 'ACTIVE',
        },
      });

      await prisma.worker.create({
        data: {
          id: worker2Id,
          workerId: `EMP-S2-${timestamp}`,
          name: 'Sandeep Gaikwad',
          phone: '9123456789',
          skillCategory: 'Fitter',
          dailyWagePaise: 75000,
          status: 'ACTIVE',
        },
      });

      // 3. Setup Invoices for Clients
      await prisma.invoice.create({
        data: {
          id: `inv-sec1-${timestamp}`,
          invoiceNo: `INV-SEC-ALPHA-${timestamp}`,
          clientId: client1Id,
          month: testMonth,
          date: new Date('2026-06-05'),
          dueDate: new Date('2026-07-05'),
          subtotal: 10000000,
          total: 11800000,
          paidAmount: 0,
        },
      });

      await prisma.invoice.create({
        data: {
          id: `inv-sec2-${timestamp}`,
          invoiceNo: `INV-SEC-BETA-${timestamp}`,
          clientId: client2Id,
          month: testMonth,
          date: new Date('2026-06-05'),
          dueDate: new Date('2026-07-05'),
          subtotal: 20000000,
          total: 23600000,
          paidAmount: 0,
        },
      });

      done();
    });
  });

  afterAll(async () => {
    await prisma.selfServiceAccessLog.deleteMany({});
    await prisma.selfServiceShareToken.deleteMany({});
    await prisma.invoice.deleteMany({ where: { clientId: { in: [client1Id, client2Id] } } });
    await prisma.worker.deleteMany({ where: { id: { in: [worker1Id, worker2Id] } } });
    await prisma.clientSite.deleteMany({ where: { id: { in: [site1Id, site2Id] } } });
    await prisma.client.deleteMany({ where: { id: { in: [client1Id, client2Id] } } });
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  test('1. Tokens are hashed in database (Plaintext never stored)', async () => {
    const res = await fetch(`${baseUrl}/self-service/generate-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        entityType: 'WORKER_PAYSLIP',
        entityId: worker1Id,
        month: testMonth,
        validityHours: 24,
      }),
    });

    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.token).toBeDefined();

    // Verify token in DB is NOT plaintext
    const dbRecord = await prisma.selfServiceShareToken.findUnique({
      where: { id: data.tokenId },
    });
    expect(dbRecord).not.toBeNull();
    // Raw token must NOT equal stored tokenHash
    expect(dbRecord?.tokenHash).not.toBe(data.token);
    // Stored hash must match SHA-256 of raw token
    const expectedHash = crypto.createHash('sha256').update(data.token).digest('hex');
    expect(dbRecord?.tokenHash).toBe(expectedHash);
  });

  test('2. Expired token returns 410 Gone and logs access attempt', async () => {
    // Generate expired token
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiredRecord = await prisma.selfServiceShareToken.create({
      data: {
        tokenHash,
        entityType: 'WORKER_PAYSLIP',
        entityId: worker1Id,
        month: testMonth,
        expiresAt: new Date(Date.now() - 3600000), // Expired 1 hour ago
      },
    });

    const verifyRes = await fetch(`${baseUrl}/self-service/verify?token=${rawToken}`);
    expect(verifyRes.status).toBe(410);
    const errData = await verifyRes.json();
    expect(errData.error).toContain('expired');

    // Verify access log recorded failure
    const log = await prisma.selfServiceAccessLog.findFirst({
      where: { tokenId: expiredRecord.id },
      orderBy: { accessedAt: 'desc' },
    });
    expect(log).not.toBeNull();
    expect(log?.success).toBe(false);
    expect(log?.blockedReason).toBe('TOKEN_EXPIRED');
  });

  test('3. Revoked token returns 403 Forbidden and logs access attempt', async () => {
    // Generate valid token
    const genRes = await fetch(`${baseUrl}/self-service/generate-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        entityType: 'WORKER_PAYSLIP',
        entityId: worker1Id,
        month: testMonth,
        validityHours: 48,
      }),
    });
    const { token, tokenId } = await genRes.json();

    // Revoke token
    const revokeRes = await fetch(`${baseUrl}/self-service/revoke`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        tokenId,
        reason: 'Worker requested revocation due to phone theft',
      }),
    });
    expect(revokeRes.status).toBe(200);

    // Verify revoked token is blocked
    const verifyRes = await fetch(`${baseUrl}/self-service/verify?token=${token}`);
    expect(verifyRes.status).toBe(403);
    const errData = await verifyRes.json();
    expect(errData.error).toContain('revoked');

    const log = await prisma.selfServiceAccessLog.findFirst({
      where: { tokenId },
      orderBy: { accessedAt: 'desc' },
    });
    expect(log?.success).toBe(false);
    expect(log?.blockedReason).toBe('TOKEN_REVOKED');
  });

  test('4. Regenerating a token revokes the previous token and issues a new active token', async () => {
    const genRes = await fetch(`${baseUrl}/self-service/generate-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        entityType: 'CLIENT_PORTAL',
        entityId: client1Id,
        month: testMonth,
        validityHours: 24,
      }),
    });
    const { token: oldToken, tokenId: oldTokenId } = await genRes.json();

    // Regenerate
    const regenRes = await fetch(`${baseUrl}/self-service/regenerate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        tokenId: oldTokenId,
        validityHours: 72,
      }),
    });
    expect(regenRes.status).toBe(201);
    const regenData = await regenRes.json();
    expect(regenData.newToken).toBeDefined();
    expect(regenData.newToken).not.toBe(oldToken);

    // Old token must be revoked
    const oldVerify = await fetch(`${baseUrl}/self-service/verify?token=${oldToken}`);
    expect(oldVerify.status).toBe(403);

    // New token must succeed
    const newVerify = await fetch(`${baseUrl}/self-service/verify?token=${regenData.newToken}`);
    expect(newVerify.status).toBe(200);
  });

  test('5. Tampered or invalid token returns 404 Not Found', async () => {
    const fakeToken = 'deadbeefcafebabe1234567890abcdefdeadbeefcafebabe1234567890abcdef';
    const verifyRes = await fetch(`${baseUrl}/self-service/verify?token=${fakeToken}`);
    expect(verifyRes.status).toBe(404);
  });

  test('6. Cross-Worker isolation and sensitive field masking', async () => {
    // Generate token for Worker 1
    const gen1 = await fetch(`${baseUrl}/self-service/generate-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ entityType: 'WORKER_PAYSLIP', entityId: worker1Id, month: testMonth }),
    });
    const { token: token1 } = await gen1.json();

    // Generate token for Worker 2
    const gen2 = await fetch(`${baseUrl}/self-service/generate-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ entityType: 'WORKER_PAYSLIP', entityId: worker2Id, month: testMonth }),
    });
    const { token: token2 } = await gen2.json();

    const verify1 = await fetch(`${baseUrl}/self-service/verify?token=${token1}`);
    const data1 = await verify1.json();
    expect(data1.worker.name).toBe('Ramesh Pawar');
    // Field masking check
    expect(data1.worker.phoneMasked).toBe('XXXXXX3210'); // Last 4 digits visible
    expect(data1.worker.name).not.toContain('Sandeep Gaikwad');

    const verify2 = await fetch(`${baseUrl}/self-service/verify?token=${token2}`);
    const data2 = await verify2.json();
    expect(data2.worker.name).toBe('Sandeep Gaikwad');
    expect(data2.worker.phoneMasked).toBe('XXXXXX6789');
    expect(data2.worker.name).not.toContain('Ramesh Pawar');
  });

  test('7. Cross-Client isolation and GSTIN masking', async () => {
    // Client Alpha token
    const genAlpha = await fetch(`${baseUrl}/self-service/generate-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ entityType: 'CLIENT_PORTAL', entityId: client1Id, month: testMonth }),
    });
    const { token: tokenAlpha } = await genAlpha.json();

    // Client Beta token
    const genBeta = await fetch(`${baseUrl}/self-service/generate-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ entityType: 'CLIENT_PORTAL', entityId: client2Id, month: testMonth }),
    });
    const { token: tokenBeta } = await genBeta.json();

    // Client Alpha verify
    const verifyAlpha = await fetch(`${baseUrl}/self-service/verify?token=${tokenAlpha}`);
    const dataAlpha = await verifyAlpha.json();
    expect(dataAlpha.client.name).toBe('Client Alpha Automotive');
    expect(dataAlpha.client.gstinMasked).toBe('XXXXXXXXXX1A1Z1');
    expect(dataAlpha.invoices.length).toBe(1);
    expect(dataAlpha.invoices[0].invoiceNo).toContain('ALPHA');
    // Never leak Beta invoice
    expect(JSON.stringify(dataAlpha.invoices)).not.toContain('BETA');

    // Client Beta verify
    const verifyBeta = await fetch(`${baseUrl}/self-service/verify?token=${tokenBeta}`);
    const dataBeta = await verifyBeta.json();
    expect(dataBeta.client.name).toBe('Client Beta Engineering');
    expect(dataBeta.invoices.length).toBe(1);
    expect(dataBeta.invoices[0].invoiceNo).toContain('BETA');
    expect(JSON.stringify(dataBeta.invoices)).not.toContain('ALPHA');
  });
});
