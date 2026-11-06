import prisma from '../prisma';
import jwt from 'jsonwebtoken';
import { Role, AttendanceStatus } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import app from '../index';

describe('Offline Attendance Conflict Handling (Hardening Phase D)', () => {
  let server: any;
  let baseUrl: string;
  let supervisorToken: string;

  const timestamp = Date.now();
  const testWorkerId = `w-conf-${timestamp}`;
  const testClientId = `c-conf-${timestamp}`;
  const testSiteId = `s-conf-${timestamp}`;
  const testDate = '2026-05-10';

  beforeAll((done) => {
    supervisorToken = jwt.sign(
      { id: 'usr-sup-test', username: 'supervisor_ramesh', role: Role.SUPERVISOR, name: 'Ramesh Supervisor' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    server = app.listen(0, async () => {
      const port = (server.address() as any).port;
      baseUrl = `http://127.0.0.1:${port}/api`;

      // Setup client and site
      await prisma.client.create({
        data: {
          id: testClientId,
          name: 'Conflict Test Client Ltd',
          gstin: '27AAAAC1234D1Z5',
          billingAddress: 'Pune MIDC',
          state: 'Maharashtra',
        },
      });

      await prisma.clientSite.create({
        data: {
          id: testSiteId,
          clientId: testClientId,
          name: 'Chakan Unit 9',
        },
      });

      // Setup worker
      await prisma.worker.create({
        data: {
          id: testWorkerId,
          workerId: `CONF-${Date.now().toString().slice(-4)}`,
          name: 'Suresh Patil',
          phone: '9123456789',
          skillCategory: 'Welder',
          dailyWagePaise: 75000,
          status: 'ACTIVE',
        },
      });

      done();
    });
  });

  afterAll(async () => {
    await prisma.attendanceConflict.deleteMany({ where: { workerId: testWorkerId } });
    await prisma.attendance.deleteMany({ where: { workerId: testWorkerId } });
    await prisma.worker.deleteMany({ where: { id: testWorkerId } });
    await prisma.clientSite.deleteMany({ where: { id: testSiteId } });
    await prisma.client.deleteMany({ where: { id: testClientId } });
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  test('Server has ABSENT; supervisor submits offline PRESENT; conflict is detected without data loss', async () => {
    // 1. Existing server record created by reviewer/admin earlier
    await prisma.attendance.create({
      data: {
        workerId: testWorkerId,
        siteId: testSiteId,
        date: new Date(testDate),
        status: AttendanceStatus.ABSENT,
        overtimeHours: 0,
        shift: 'Morning',
        markedByUserId: 'admin_reviewer',
      },
    });

    // 2. Supervisor syncs offline entry with PRESENT and 2 hours OT
    const syncRes = await fetch(`${baseUrl}/attendance/mobile-bulk`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supervisorToken}`,
      },
      body: JSON.stringify({
        siteId: testSiteId,
        date: testDate,
        clientTimestamp: new Date('2026-05-10T09:30:00Z').toISOString(),
        records: [
          {
            workerId: testWorkerId,
            status: 'PRESENT',
            overtimeHours: 2,
            shift: 'Morning',
          },
        ],
      }),
    });

    expect(syncRes.status).toBe(200);
    const syncData = await syncRes.json();
    expect(syncData.hasConflicts).toBe(true);
    expect(syncData.conflicts.length).toBe(1);

    const conflict = syncData.conflicts[0];
    expect(conflict.workerId).toBe(testWorkerId);
    expect(conflict.server.status).toBe('ABSENT');
    expect(conflict.client.status).toBe('PRESENT');
    expect(conflict.client.overtimeHours).toBe(2);

    // 3. Verify server record was NOT silently overwritten
    const currentAtt = await prisma.attendance.findUnique({
      where: { workerId_date: { workerId: testWorkerId, date: new Date(testDate) } },
    });
    expect(currentAtt?.status).toBe(AttendanceStatus.ABSENT);

    // 4. Verify AttendanceConflict row was stored in DB
    const dbConflict = await prisma.attendanceConflict.findUnique({
      where: { workerId_date: { workerId: testWorkerId, date: new Date(testDate) } },
    });
    expect(dbConflict).not.toBeNull();
    expect(dbConflict?.resolved).toBe(false);
    expect(dbConflict?.serverStatus).toBe(AttendanceStatus.ABSENT);
    expect(dbConflict?.clientStatus).toBe(AttendanceStatus.PRESENT);

    // 5. Explicitly resolve the conflict choosing CLIENT_WINS
    const resolveRes = await fetch(`${baseUrl}/attendance/resolve-conflict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supervisorToken}`,
      },
      body: JSON.stringify({
        conflictId: dbConflict?.id,
        chosenResolution: 'CLIENT_WINS',
        notes: 'Supervisor physically verified Suresh was welding on Unit 9 line.',
      }),
    });

    expect(resolveRes.status).toBe(200);
    const resolveData = await resolveRes.json();
    expect(resolveData.success).toBe(true);
    expect(resolveData.conflict.resolved).toBe(true);
    expect(resolveData.conflict.chosenResolution).toBe('CLIENT_WINS');

    // 6. Verify live attendance record is now updated to PRESENT with 2 hours OT
    const resolvedAtt = await prisma.attendance.findUnique({
      where: { workerId_date: { workerId: testWorkerId, date: new Date(testDate) } },
    });
    expect(resolvedAtt?.status).toBe(AttendanceStatus.PRESENT);
    expect(resolvedAtt?.overtimeHours).toBe(2);
  });
});
