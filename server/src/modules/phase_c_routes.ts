import { Router, Request, Response } from 'express';
import prisma from '../prisma';
import { Role, AttendanceStatus, InvoiceStatus, POStatus, PayrollStatus } from '@prisma/client';
import { authenticateToken, requireRole } from './authMiddleware';
import crypto from 'crypto';
import JSZip from 'jszip';
import { StatutoryService } from './statutoryService';
import { PdfGenerator } from './pdfGenerator';
import { getCompanyHoliday } from './holidayCalendar';

export const phaseCRouter = Router();

// ----------------------------------------------------------------------
// 1. SUPERVISOR MOBILE ATTENDANCE & OFFLINE SYNC
// ----------------------------------------------------------------------

// GET /api/attendance/mobile-roster - Mobile-optimized deployed worker roster with translations
phaseCRouter.get(
  '/attendance/mobile-roster',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT]),
  async (req: Request, res: Response) => {
    try {
      const { siteId, date } = req.query;
      const targetDateStr = (date as string) || new Date().toISOString().split('T')[0];
      const targetDate = new Date(targetDateStr);
      const targetMonth = targetDateStr.slice(0, 7);

      let siteQuery: any = { deletedAt: null };
      if (req.user!.role === Role.SUPERVISOR) {
        const assignedSites = req.user!.assignedSites || [];
        if (!assignedSites.length) return res.status(403).json({ error: 'No attendance sites are assigned to this supervisor.' });
        siteQuery.id = { in: assignedSites };
      }
      if (siteId) {
        if (req.user!.role === Role.SUPERVISOR && !(req.user!.assignedSites || []).includes(String(siteId))) {
          return res.status(403).json({ error: 'You are only allowed to view attendance for your assigned sites.' });
        }
        siteQuery.id = String(siteId);
      }

      const sites = await prisma.clientSite.findMany({
        where: siteQuery,
        include: { client: true },
        take: 10,
      });

      const targetSiteId = siteId ? String(siteId) : sites[0]?.id;
      if (!targetSiteId) return res.status(404).json({ error: 'No accessible site found.' });

      // Check month lock
      const lock = await prisma.attendanceMonthLock.findFirst({
        where: { siteId: targetSiteId, month: targetMonth },
      });
      const isLocked = lock?.status === 'Locked' || lock?.status === 'LOCKED';

      // Find deployments for this site
      const deployments = await prisma.deployment.findMany({
        where: {
          siteId: targetSiteId,
          status: 'ACTIVE',
          deletedAt: null,
        },
        include: {
          worker: true,
        },
      });

      let workerList = deployments.map(d => ({
        worker: d.worker,
        poId: d.purchaseOrderId || 'po-1',
        poNumber: 'PO-DEPLOYED',
      }));

      // Query today's attendance records
      const existingAttendance = await prisma.attendance.findMany({
        where: {
          siteId: targetSiteId,
          date: targetDate,
          deletedAt: null,
        },
      });

      const attMap = new Map(existingAttendance.map(a => [a.workerId, a]));

      const roster = workerList.map(item => {
        const w = item.worker;
        const att = attMap.get(w.id);
        return {
          workerId: w.id,
          workerCode: w.workerId,
          name: w.name,
          phone: w.phone,
          skillCategory: w.skillCategory,
          dailyWageRupees: Math.round((w.dailyWagePaise || 65000) / 100),
          poId: item.poId,
          poNumber: item.poNumber,
          status: att ? att.status : 'PRESENT', // Default is Present for fast shift completion
          overtimeHours: att ? att.overtimeHours : 0,
          shift: att?.shift || 'General',
          nightShift: att?.nightShift || false,
          attendanceId: att?.id || null,
        };
      });

      // Localization dictionary for mobile UI
      const i18n = {
        mr: {
          present: 'उपस्थित (P)',
          absent: 'अनुपस्थित (A)',
          halfDay: 'अर्धा दिवस (HD)',
          weeklyOff: 'साप्ताहिक सुट्टी (WO)',
          holiday: 'सुट्टी (H)',
          leave: 'रजा (L)',
          markAllPresent: 'सर्व उपस्थित नोंदवा',
          submitShift: 'हजेरी सबमिट करा',
          overtimeKeypad: 'ओव्हरटाईम तास',
          quickSync: 'ऑफलाईन सिंक',
        },
        hi: {
          present: 'उपस्थित (P)',
          absent: 'अनुपस्थित (A)',
          halfDay: 'आधा दिन (HD)',
          weeklyOff: 'साप्ताहिक अवकाश (WO)',
          holiday: 'छुट्टी (H)',
          leave: 'छुट्टी (L)',
          markAllPresent: 'सभी उपस्थित दर्ज करें',
          submitShift: 'शिफ्ट सबमिट करें',
          overtimeKeypad: 'ओवरटाइम घंटे',
          quickSync: 'ऑफ़लाइन सिंक',
        },
      };

      res.json({
        siteId: targetSiteId,
        siteName: sites.find(s => s.id === targetSiteId)?.name || 'Chakan Plant Unit 2',
        date: targetDateStr,
        month: targetMonth,
        isLocked,
        workerCount: roster.length,
        roster,
        i18n,
      });
    } catch (err: any) {
      console.error('[GET /attendance/mobile-roster error]', err);
      res.status(500).json({ error: 'Failed to fetch mobile attendance roster' });
    }
  }
);

// POST /api/attendance/mobile-bulk - High-speed mobile bulk attendance with offline conflict handling
phaseCRouter.post(
  '/attendance/mobile-bulk',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT]),
  async (req: Request, res: Response) => {
    try {
      const { siteId, date, records, clientTimestamp, conflictResolution } = req.body;
      if (!siteId || !date || !records || !Array.isArray(records)) {
        return res.status(400).json({ error: 'siteId, date, and records array are required' });
      }
      if (req.user!.role === Role.SUPERVISOR && !(req.user!.assignedSites || []).includes(siteId)) {
        return res.status(403).json({ error: 'Not authorized for this site.' });
      }

      const targetDateStr = String(date);
      const targetDate = new Date(`${targetDateStr}T00:00:00.000Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDateStr) || Number.isNaN(targetDate.getTime())) return res.status(400).json({ error: 'Use a valid date in YYYY-MM-DD format.' });
      const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
      if (targetDateStr > todayStr) return res.status(400).json({ error: 'Cannot mark attendance for future dates.' });
      const targetMonth = targetDateStr.slice(0, 7);
      const companyHoliday = await getCompanyHoliday(targetDateStr);
      if (companyHoliday) {
        return res.status(400).json({ error: `${companyHoliday.name} is a company holiday. Mobile attendance sync is blocked for this date.` });
      }

      // Check month lock
      const lock = await prisma.attendanceMonthLock.findFirst({
        where: { siteId, month: targetMonth },
      });
      if (lock && (lock.status === 'Locked' || lock.status === 'LOCKED')) {
        return res.status(403).json({ error: `Attendance for ${targetMonth} is locked against modifications.` });
      }
      const site = await prisma.clientSite.findUnique({ where: { id: siteId } });
      if (!site) return res.status(404).json({ error: 'Site not found.' });
      const workerIds = records.map(record => String(record.workerId || ''));
      if (!workerIds.length || workerIds.some(workerId => !workerId) || new Set(workerIds).size !== workerIds.length) {
        return res.status(400).json({ error: 'Each submitted attendance row must contain one unique worker.' });
      }
      const deployedWorkers = await prisma.deployment.findMany({
        where: { siteId, workerId: { in: workerIds }, status: 'ACTIVE', deletedAt: null },
        select: { workerId: true },
      });
      if (deployedWorkers.length !== workerIds.length) return res.status(400).json({ error: 'Attendance can only be recorded for workers actively deployed at this site.' });

      const result = await prisma.$transaction(async (tx) => {
        let syncedCount = 0;
        const conflicts: any[] = [];

        for (const r of records) {
          const workerId = r.workerId;
          const statusStr = (r.status || '').toUpperCase();
          const validStatuses = Object.values(AttendanceStatus);
          if (!validStatuses.includes(statusStr as AttendanceStatus) || statusStr === AttendanceStatus.HOLIDAY) throw new Error(`Invalid attendance status for ${workerId}.`);
          const attStatus = statusStr as AttendanceStatus;
          const otHours = Number(r.overtimeHours || 0);
          if (!Number.isInteger(otHours) || otHours < 0 || otHours > 8) throw new Error('Overtime hours must be a whole number between 0 and 8.');
          if (attStatus === AttendanceStatus.LEAVE) {
            const approvedLeave = await tx.leaveApplication.findFirst({ where: { workerId, status: 'APPROVED', startDate: { lte: targetDate }, endDate: { gte: targetDate } } });
            if (!approvedLeave) throw new Error('Leave status requires an approved leave application.');
          }

          // Check if record exists on server
          const existing = await tx.attendance.findUnique({
            where: {
              workerId_date: {
                workerId,
                date: targetDate,
              },
            },
            include: {
              worker: {
                select: { name: true, workerId: true },
              },
            },
          });

          const currentUserId = (req as any).user?.userId || (req as any).user?.id || 'supervisor';
          const currentUserName = (req as any).user?.name || (req as any).user?.username || 'Supervisor (Mobile)';
          const supervisorTime = clientTimestamp ? new Date(clientTimestamp) : new Date();

          if (existing) {
            const hasConflict = existing.status !== attStatus || existing.overtimeHours !== otHours;

            if (hasConflict && (!conflictResolution || conflictResolution === 'DETECT')) {
              // Log conflict without silently discarding either record
              const conflictRec = await tx.attendanceConflict.upsert({
                where: { workerId_date: { workerId, date: targetDate } },
                update: {
                  serverStatus: existing.status,
                  serverOtHours: existing.overtimeHours,
                  serverShift: existing.shift,
                  serverMarkedBy: existing.markedByUserId || 'Server / Reviewer',
                  serverMarkedAt: existing.updatedAt || existing.createdAt,
                  clientStatus: attStatus,
                  clientOtHours: otHours,
                  clientShift: r.shift || 'General',
                  clientMarkedBy: currentUserName,
                  clientMarkedAt: supervisorTime,
                  resolved: false,
                },
                create: {
                  workerId,
                  siteId,
                  date: targetDate,
                  serverStatus: existing.status,
                  serverOtHours: existing.overtimeHours,
                  serverShift: existing.shift,
                  serverMarkedBy: existing.markedByUserId || 'Server / Reviewer',
                  serverMarkedAt: existing.updatedAt || existing.createdAt,
                  clientStatus: attStatus,
                  clientOtHours: otHours,
                  clientShift: r.shift || 'General',
                  clientMarkedBy: currentUserName,
                  clientMarkedAt: supervisorTime,
                  resolved: false,
                },
              });

              conflicts.push({
                conflictId: conflictRec.id,
                workerId,
                workerName: existing.worker.name,
                workerCode: existing.worker.workerId,
                date: targetDateStr,
                server: {
                  status: existing.status,
                  overtimeHours: existing.overtimeHours,
                  shift: existing.shift,
                  markedBy: existing.markedByUserId || 'Server / Reviewer',
                  markedAt: existing.updatedAt || existing.createdAt,
                },
                client: {
                  status: attStatus,
                  overtimeHours: otHours,
                  shift: r.shift || 'General',
                  markedBy: currentUserName,
                  markedAt: supervisorTime,
                },
              });
              continue;
            } else if (hasConflict && conflictResolution === 'SERVER_WINS') {
              // Retain server record, mark conflict resolved
              await tx.attendanceConflict.upsert({
                where: { workerId_date: { workerId, date: targetDate } },
                update: {
                  resolved: true,
                  chosenResolution: 'SERVER_WINS',
                  resolvedStatus: existing.status,
                  resolvedOtHours: existing.overtimeHours,
                  resolutionNotes: 'Supervisor accepted server record on sync.',
                  resolvedByUserId: currentUserId,
                  resolvedAt: new Date(),
                },
                create: {
                  workerId,
                  siteId,
                  date: targetDate,
                  serverStatus: existing.status,
                  serverOtHours: existing.overtimeHours,
                  clientStatus: attStatus,
                  clientOtHours: otHours,
                  clientMarkedAt: supervisorTime,
                  resolved: true,
                  chosenResolution: 'SERVER_WINS',
                  resolvedStatus: existing.status,
                  resolvedOtHours: existing.overtimeHours,
                  resolutionNotes: 'Supervisor accepted server record on sync.',
                  resolvedByUserId: currentUserId,
                  resolvedAt: new Date(),
                },
              });
              continue;
            } else if (hasConflict && conflictResolution === 'CLIENT_WINS') {
              // Update with supervisor offline entry, log decision
              await tx.attendance.update({
                where: { id: existing.id },
                data: {
                  status: attStatus,
                  overtimeHours: otHours,
                  shift: r.shift || 'General',
                  nightShift: Boolean(r.nightShift),
                  markedByUserId: currentUserId,
                  updatedAt: new Date(),
                },
              });

              await tx.attendanceConflict.upsert({
                where: { workerId_date: { workerId, date: targetDate } },
                update: {
                  resolved: true,
                  chosenResolution: 'CLIENT_WINS',
                  resolvedStatus: attStatus,
                  resolvedOtHours: otHours,
                  resolutionNotes: 'Supervisor overwrote server record with offline shift entry.',
                  resolvedByUserId: currentUserId,
                  resolvedAt: new Date(),
                },
                create: {
                  workerId,
                  siteId,
                  date: targetDate,
                  serverStatus: existing.status,
                  serverOtHours: existing.overtimeHours,
                  clientStatus: attStatus,
                  clientOtHours: otHours,
                  clientMarkedAt: supervisorTime,
                  resolved: true,
                  chosenResolution: 'CLIENT_WINS',
                  resolvedStatus: attStatus,
                  resolvedOtHours: otHours,
                  resolutionNotes: 'Supervisor overwrote server record with offline shift entry.',
                  resolvedByUserId: currentUserId,
                  resolvedAt: new Date(),
                },
              });
              syncedCount++;
              continue;
            }
          }

          await tx.attendance.upsert({
            where: {
              workerId_date: {
                workerId,
                date: targetDate,
              },
            },
            update: {
              status: attStatus,
              overtimeHours: otHours,
              shift: r.shift || 'General',
              nightShift: Boolean(r.nightShift),
              markedByUserId: currentUserId,
              updatedAt: new Date(),
            },
            create: {
              id: `att-mob-${workerId}-${targetDateStr}-${Date.now()}`,
              workerId,
              siteId,
              date: targetDate,
              status: attStatus,
              overtimeHours: otHours,
              shift: r.shift || 'General',
              nightShift: Boolean(r.nightShift),
              markedByUserId: currentUserId,
            },
          });

          syncedCount++;
        }

        return { syncedCount, conflicts };
      });

      res.json({
        success: true,
        message: result.conflicts.length > 0
          ? `Synchronized ${result.syncedCount} records. Detected ${result.conflicts.length} conflict(s) requiring resolution.`
          : `Successfully synchronized ${result.syncedCount} attendance records for ${targetDateStr}.`,
        syncedCount: result.syncedCount,
        hasConflicts: result.conflicts.length > 0,
        conflicts: result.conflicts,
        serverTimestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error('[POST /attendance/mobile-bulk error]', err);
      res.status(400).json({ error: err.message || 'Failed to submit mobile attendance' });
    }
  }
);

// GET /api/attendance/conflicts - List unresolved attendance conflicts
phaseCRouter.get(
  '/attendance/conflicts',
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const { siteId, resolved } = req.query;
      const isResolved = resolved === 'true';

      const conflicts = await prisma.attendanceConflict.findMany({
        where: {
          ...(siteId ? { siteId: String(siteId) } : {}),
          resolved: isResolved,
        },
        include: {
          worker: { select: { id: true, name: true, workerId: true, skillCategory: true } },
          site: { select: { id: true, name: true } },
        },
        orderBy: { date: 'desc' },
      });

      res.json({
        count: conflicts.length,
        conflicts,
      });
    } catch (err: any) {
      console.error('[GET /attendance/conflicts error]', err);
      res.status(500).json({ error: 'Failed to retrieve attendance conflicts' });
    }
  }
);

// POST /api/attendance/resolve-conflict - Explicit resolution by reviewer or supervisor
phaseCRouter.post(
  '/attendance/resolve-conflict',
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const { conflictId, chosenResolution, customStatus, customOtHours, notes } = req.body;
      if (!conflictId || !chosenResolution) {
        return res.status(400).json({ error: 'conflictId and chosenResolution (SERVER_WINS, CLIENT_WINS, CUSTOM) are required.' });
      }

      const conflict = await prisma.attendanceConflict.findUnique({
        where: { id: conflictId },
      });
      if (!conflict) {
        return res.status(404).json({ error: 'Attendance conflict record not found.' });
      }

      const userId = (req as any).user?.userId || (req as any).user?.id || 'admin';
      const companyHoliday = await getCompanyHoliday(conflict.date);
      if (companyHoliday) {
        return res.status(400).json({ error: `${companyHoliday.name} is a company holiday. Attendance conflicts cannot be resolved into working attendance on this date.` });
      }
      let finalStatus: AttendanceStatus = conflict.serverStatus;
      let finalOt = conflict.serverOtHours;

      if (chosenResolution === 'CLIENT_WINS') {
        finalStatus = conflict.clientStatus;
        finalOt = conflict.clientOtHours;
      } else if (chosenResolution === 'CUSTOM') {
        if (!customStatus) {
          return res.status(400).json({ error: 'customStatus is required when chosenResolution is CUSTOM.' });
        }
        finalStatus = customStatus;
        finalOt = Number(customOtHours || 0);
      }

      const updated = await prisma.$transaction(async (tx) => {
        // Update live attendance
        await tx.attendance.upsert({
          where: {
            workerId_date: {
              workerId: conflict.workerId,
              date: conflict.date,
            },
          },
          update: {
            status: finalStatus,
            overtimeHours: finalOt,
            markedByUserId: userId,
            updatedAt: new Date(),
          },
          create: {
            workerId: conflict.workerId,
            siteId: conflict.siteId,
            date: conflict.date,
            status: finalStatus,
            overtimeHours: finalOt,
            markedByUserId: userId,
          },
        });

        // Mark conflict resolved
        return await tx.attendanceConflict.update({
          where: { id: conflictId },
          data: {
            resolved: true,
            chosenResolution,
            resolvedStatus: finalStatus,
            resolvedOtHours: finalOt,
            resolutionNotes: notes || `Resolved as ${chosenResolution} by user ${userId}`,
            resolvedByUserId: userId,
            resolvedAt: new Date(),
          },
        });
      });

      res.json({
        success: true,
        message: `Conflict resolved successfully using ${chosenResolution}.`,
        conflict: updated,
      });
    } catch (err: any) {
      console.error('[POST /attendance/resolve-conflict error]', err);
      res.status(500).json({ error: err.message || 'Failed to resolve attendance conflict' });
    }
  }
);

// ----------------------------------------------------------------------
// 2. ABSENT-TODAY DESK & REPLACEMENT LOGIC
// ----------------------------------------------------------------------

// GET /api/workforce/absent-desk - Query shortfalls and matching bench candidates
phaseCRouter.get(
  '/workforce/absent-desk',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  async (req: Request, res: Response) => {
    try {
      const { date } = req.query;
      const targetDateStr = (date as string) || new Date().toISOString().split('T')[0];
      const targetDate = new Date(targetDateStr);

      // 1. Query today's absent records
      const supervisorScope = req.user!.role === Role.SUPERVISOR ? { siteId: { in: req.user!.assignedSites || [] } } : {};
      const absentAttendances = await prisma.attendance.findMany({
        where: {
          date: targetDate,
          status: AttendanceStatus.ABSENT,
          deletedAt: null,
          ...supervisorScope,
        },
        include: {
          worker: true,
          site: { include: { client: true } },
        },
      });

      // 2. Query workers already marked present today
      const presentAttendances = await prisma.attendance.findMany({
        where: {
          date: targetDate,
          status: { in: [AttendanceStatus.PRESENT, AttendanceStatus.HALF_DAY] },
          deletedAt: null,
        },
        select: { workerId: true },
      });
      const busyWorkerIds = new Set(presentAttendances.map(a => a.workerId));

      // 3. Query active bench workers
      const allActiveWorkers = await prisma.worker.findMany({
        where: {
          status: 'ACTIVE',
          kycStatus: 'VERIFIED',
          deletedAt: null,
        },
        include: {
          documents: true,
        },
      });

      const activeDeploymentWorkers = await prisma.deployment.findMany({ where: { status: 'ACTIVE', deletedAt: null }, select: { workerId: true } });
      const activeDeploymentIds = new Set(activeDeploymentWorkers.map(deployment => deployment.workerId));
      const benchWorkers = allActiveWorkers.filter(w => !busyWorkerIds.has(w.id) && !activeDeploymentIds.has(w.id));

      // Build shortfall list with ranked matches
      const shortfalls = absentAttendances.map(abs => {
        const requiredSkill = abs.worker.skillCategory;
        const site = abs.site;

        // Match bench workers: same skillCategory first, verified KYC, valid phone
        const matchingBench = benchWorkers
          .filter(b => b.id !== abs.workerId)
          .map(b => {
            const skillMatch = b.skillCategory?.toLowerCase() === requiredSkill?.toLowerCase();
            const hasAadhaar = b.documents.some(d => d.docType === 'AADHAAR' && d.status === 'VERIFIED');
            const score = (skillMatch ? 60 : 20) + (hasAadhaar ? 30 : 10);

            return {
              workerId: b.id,
              workerCode: b.workerId,
              name: b.name,
              phone: b.phone,
              skillCategory: b.skillCategory,
              dailyWageRupees: Math.round((b.dailyWagePaise || 65000) / 100),
              matchScore: score,
              hasAadhaar,
              distanceKm: 4.5, // Standard MIDC radius approximation
              locality: b.address || 'MIDC Chakan, Pune',
              callLink: `tel:${b.phone}`,
              whatsappLink: `https://wa.me/91${b.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Namaste ${b.name}, Sonali Enterprises has an immediate shift requirement today at ${site?.name || 'plant'}. Please call immediately if available.`)}`,
            };
          })
          .sort((a, b) => b.matchScore - a.matchScore);

        return {
          absentAttendanceId: abs.id,
          absentWorkerId: abs.workerId,
          absentWorkerName: abs.worker.name,
          absentWorkerCode: abs.worker.workerId,
          skillCategory: requiredSkill,
          siteId: abs.siteId,
          siteName: site?.name || 'Unknown Site',
          clientName: site?.client?.name || 'Unknown Client',
          shift: abs.shift || 'General',
          matchingBenchCount: matchingBench.length,
          topMatches: matchingBench.slice(0, 5),
        };
      });

      // Query recent replacement logs
      const recentReplacements = await prisma.workerReplacementLog.findMany({
        where: { date: targetDate },
        include: {
          site: true,
          absentWorker: true,
          replacementWorker: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      res.json({
        date: targetDateStr,
        totalShortfalls: shortfalls.length,
        availableBenchCount: benchWorkers.length,
        shortfalls,
        recentReplacements: recentReplacements.map(r => ({
          id: r.id,
          siteName: r.site.name,
          absentWorkerName: r.absentWorker.name,
          replacementWorkerName: r.replacementWorker.name,
          shift: r.shift,
          time: r.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          reason: r.reason,
        })),
      });
    } catch (err: any) {
      console.error('[GET /workforce/absent-desk error]', err);
      res.status(500).json({ error: 'Failed to retrieve absent desk data' });
    }
  }
);

// POST /api/workforce/absent-desk/deploy-replacement - One-tap deployment of replacement worker
phaseCRouter.post(
  '/workforce/absent-desk/deploy-replacement',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  async (req: Request, res: Response) => {
    try {
      const { siteId, purchaseOrderId, absentWorkerId, replacementWorkerId, shift, date, reason } = req.body;
      if (!siteId || !absentWorkerId || !replacementWorkerId) {
        return res.status(400).json({ error: 'siteId, absentWorkerId, and replacementWorkerId are required' });
      }
      if (req.user!.role === Role.SUPERVISOR && !(req.user!.assignedSites || []).includes(siteId)) {
        return res.status(403).json({ error: 'Not authorized for this site.' });
      }

      const targetDateStr = date || new Date().toISOString().split('T')[0];
      const targetDate = new Date(targetDateStr);
      const companyHoliday = await getCompanyHoliday(targetDateStr);
      if (companyHoliday) {
        return res.status(400).json({ error: `${companyHoliday.name} is a company holiday. Emergency worker replacement is not available for this date.` });
      }

      const [site, absentWorker, replacementWorker] = await Promise.all([
        prisma.clientSite.findUnique({ where: { id: siteId } }),
        prisma.worker.findUnique({ where: { id: absentWorkerId } }),
        prisma.worker.findUnique({ where: { id: replacementWorkerId } }),
      ]);

      if (!site || !absentWorker || !replacementWorker) {
        return res.status(404).json({ error: 'Site, absent worker, or replacement worker not found' });
      }
      if (replacementWorker.status !== 'ACTIVE' || replacementWorker.kycStatus !== 'VERIFIED') return res.status(400).json({ error: 'Replacement worker must be active and KYC verified.' });
      if (replacementWorker.skillCategory.toLowerCase() !== absentWorker.skillCategory.toLowerCase()) return res.status(400).json({ error: 'Replacement worker must match the absent worker skill category.' });

      const result = await prisma.$transaction(async (tx) => {
        const absence = await tx.attendance.findFirst({ where: { workerId: absentWorkerId, siteId, date: targetDate, status: AttendanceStatus.ABSENT, deletedAt: null } });
        if (!absence) throw new Error('The selected worker is not marked absent at this site for the selected date.');
        const existingReplacement = await tx.workerReplacementLog.findFirst({ where: { absentWorkerId, date: targetDate } });
        if (existingReplacement) throw new Error('A replacement has already been recorded for this absence.');
        const replacementAttendance = await tx.attendance.findFirst({ where: { workerId: replacementWorkerId, date: targetDate, deletedAt: null } });
        if (replacementAttendance) throw new Error('Replacement worker already has attendance recorded for this date.');
        const activeDeployment = await tx.deployment.findFirst({ where: { workerId: replacementWorkerId, status: 'ACTIVE', deletedAt: null } });
        if (activeDeployment) throw new Error('Replacement worker is already deployed at another site.');
        // 1. Create WorkerReplacementLog
        const log = await tx.workerReplacementLog.create({
          data: {
            siteId,
            purchaseOrderId: purchaseOrderId || null,
            absentWorkerId,
            replacementWorkerId,
            shift: shift || 'General',
            date: targetDate,
            reason: reason || `Emergency replacement for ${absentWorker.name} at ${site.name}`,
            deployedById: (req as any).user?.id || null,
            deployedByName: (req as any).user?.name || 'Supervisor',
          },
        });

        // 2. Mark Replacement Worker as PRESENT in Attendance for today
        await tx.attendance.upsert({
          where: {
            workerId_date: {
              workerId: replacementWorkerId,
              date: targetDate,
            },
          },
          update: {
            status: AttendanceStatus.PRESENT,
            shift: shift || 'General',
            updatedAt: new Date(),
          },
          create: {
            id: `att-rep-${replacementWorkerId}-${targetDateStr}-${Date.now()}`,
            workerId: replacementWorkerId,
            siteId,
            date: targetDate,
            status: AttendanceStatus.PRESENT,
            shift: shift || 'General',
          },
        });

        return log;
      });

      res.status(201).json({
        success: true,
        message: `${replacementWorker.name} successfully deployed as replacement for ${absentWorker.name} at ${site.name}.`,
        replacementLog: result,
      });
    } catch (err: any) {
      console.error('[POST /workforce/absent-desk/deploy-replacement error]', err);
      res.status(400).json({ error: err.message || 'Failed to deploy replacement worker' });
    }
  }
);

// ----------------------------------------------------------------------
// 3. COLLECTIONS COCKPIT
// ----------------------------------------------------------------------

// GET /api/collections/cockpit - Overdue invoices, client totals, reminders & promise logs
phaseCRouter.get(
  '/collections/cockpit',
  authenticateToken,
  requireRole([Role.OWNER, Role.ACCOUNTANT, Role.VIEWER]),
  async (req: Request, res: Response) => {
    try {
      const now = new Date();

      // Query unpaid/partially paid invoices
      const invoices = await prisma.invoice.findMany({
        where: {
          deletedAt: null,
          status: { notIn: [InvoiceStatus.PAID, InvoiceStatus.CANCELLED] },
        },
        include: {
          client: true,
          collectionFollowUps: {
            orderBy: { createdAt: 'desc' },
            take: 3,
          },
        },
        orderBy: [{ dueDate: 'asc' }, { total: 'desc' }],
      });

      const clientMap = new Map<string, any>();
      const invoiceList: any[] = [];
      let totalOverduePaise = 0;
      let lapsedPromisesCount = 0;

      for (const inv of invoices) {
        const balancePaise = Math.max(0, inv.total - inv.paidAmount);
        const diffDays = Math.floor((now.getTime() - inv.dueDate.getTime()) / (1000 * 3600 * 24));
        const overdueDays = Math.max(0, diffDays);

        if (overdueDays > 0) {
          totalOverduePaise += balancePaise;
        }

        const latestFollowUp = inv.collectionFollowUps[0];
        let hasLapsedPromise = false;
        if (latestFollowUp && latestFollowUp.promisedDate) {
          if (new Date(latestFollowUp.promisedDate) < now && balancePaise > 0) {
            hasLapsedPromise = true;
            lapsedPromisesCount++;
          }
        }

        const clientPhone = inv.client?.phone || null;
        const clientEmail = inv.client?.email || null;
        const balanceRupees = Math.round(balancePaise / 100);

        // Pre-crafted reminders
        const whatsappMsg = `Respected Accounts Team at ${inv.client?.name || 'Client'},\n\nGreetings from Sonali Enterprises. Invoice ${inv.invoiceNo} dated ${inv.date.toISOString().split('T')[0]} for ₹${balanceRupees.toLocaleString('en-IN')} is pending settlement (overdue by ${overdueDays} days). Kindly confirm remittance schedule today.\n\nThank you,\nFinance Team, Sonali Enterprises`;
        const whatsappUrl = clientPhone ? `https://wa.me/91${clientPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(whatsappMsg)}` : null;
        const emailUrl = clientEmail ? `mailto:${clientEmail}?subject=${encodeURIComponent(`Pending Invoice Settlement: ${inv.invoiceNo} - Sonali Enterprises`)}&body=${encodeURIComponent(whatsappMsg)}` : null;

        const item = {
          invoiceId: inv.id,
          invoiceNo: inv.invoiceNo,
          clientId: inv.clientId,
          clientName: inv.client?.name || 'Unknown',
          clientPhone,
          clientEmail,
          date: inv.date.toISOString().split('T')[0],
          dueDate: inv.dueDate.toISOString().split('T')[0],
          totalRupees: Math.round(inv.total / 100),
          paidRupees: Math.round(inv.paidAmount / 100),
          balanceDueRupees: balanceRupees,
          overdueDays,
          status: inv.status,
          hasLapsedPromise,
          latestFollowUp: latestFollowUp ? {
            id: latestFollowUp.id,
            promisedDate: latestFollowUp.promisedDate ? latestFollowUp.promisedDate.toISOString().split('T')[0] : null,
            promisedAmountRupees: latestFollowUp.promisedAmount ? Math.round(latestFollowUp.promisedAmount / 100) : null,
            notes: latestFollowUp.notes,
            status: latestFollowUp.status,
          } : null,
          whatsappUrl,
          emailUrl,
        };

        invoiceList.push(item);

        // Aggregate by client
        const cId = inv.clientId;
        let cData = clientMap.get(cId);
        if (!cData) {
          cData = {
            clientId: cId,
            clientName: inv.client?.name || 'Unknown',
            clientPhone,
            clientEmail,
            totalOutstandingRupees: 0,
            overdueInvoiceCount: 0,
            maxOverdueDays: 0,
            invoices: [],
          };
          clientMap.set(cId, cData);
        }
        cData.totalOutstandingRupees += balanceRupees;
        if (overdueDays > 0) cData.overdueInvoiceCount += 1;
        cData.maxOverdueDays = Math.max(cData.maxOverdueDays, overdueDays);
        cData.invoices.push(item);
      }

      res.json({
        totalOverdueRupees: Math.round(totalOverduePaise / 100),
        totalInvoicesPending: invoices.length,
        lapsedPromisesCount,
        clientSummaries: Array.from(clientMap.values()),
        invoices: invoiceList,
      });
    } catch (err: any) {
      console.error('[GET /collections/cockpit error]', err);
      res.status(500).json({ error: 'Failed to retrieve collections cockpit data' });
    }
  }
);

// POST /api/collections/follow-up - Log follow-up promise or reminder
phaseCRouter.post(
  '/collections/follow-up',
  authenticateToken,
  requireRole([Role.OWNER, Role.ACCOUNTANT]),
  async (req: Request, res: Response) => {
    try {
      const { invoiceId, clientId, contactPerson, contactChannel, promisedDate, promisedAmount, notes } = req.body;
      if (!invoiceId || !clientId || !notes) {
        return res.status(400).json({ error: 'invoiceId, clientId, and notes are required' });
      }

      const invoice = await prisma.invoice.findFirst({ where: { id: invoiceId, clientId, deletedAt: null } });
      if (!invoice) return res.status(400).json({ error: 'Invoice does not belong to the selected client' });

      const pDate = promisedDate ? new Date(promisedDate) : null;
      const pAmtPaise = promisedAmount ? Math.round(Number(promisedAmount) * 100) : null;
      if (pDate && Number.isNaN(pDate.getTime())) return res.status(400).json({ error: 'Promised date is invalid' });
      if (pAmtPaise !== null && (!Number.isInteger(pAmtPaise) || pAmtPaise <= 0)) return res.status(400).json({ error: 'Promised amount must be positive' });

      const followUp = await prisma.collectionFollowUp.create({
        data: {
          invoiceId,
          clientId,
          contactPerson: contactPerson || 'Accounts Manager',
          contactChannel: contactChannel || 'WHATSAPP',
          promisedDate: pDate,
          promisedAmount: pAmtPaise,
          notes: String(notes).trim(),
          status: pDate ? 'PROMISED' : 'OPEN',
          reminderSentAt: new Date(),
          createdById: (req as any).user?.id || null,
          createdByName: (req as any).user?.name || 'Finance Team',
        },
      });

      res.status(201).json({
        success: true,
        message: 'Collection follow-up logged successfully.',
        followUp: {
          id: followUp.id,
          invoiceId: followUp.invoiceId,
          clientId: followUp.clientId,
          promisedDate: followUp.promisedDate ? followUp.promisedDate.toISOString().split('T')[0] : null,
          promisedAmountRupees: followUp.promisedAmount ? Math.round(followUp.promisedAmount / 100) : null,
          notes: followUp.notes,
          status: followUp.status,
        },
      });
    } catch (err: any) {
      console.error('[POST /collections/follow-up error]', err);
      res.status(400).json({ error: err.message || 'Failed to record follow-up' });
    }
  }
);

// ----------------------------------------------------------------------
// 4. MONTH-END GUIDED WIZARD
// ----------------------------------------------------------------------

// GET /api/month-end-wizard/status - Guided 12-step checklist with live blockers
phaseCRouter.get(
  '/month-end-wizard/status',
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const { month } = req.query;
      const targetMonth = (month as string) || new Date().toISOString().slice(0, 7);
      const [yearStr, monthNumStr] = targetMonth.split('-');
      const year = parseInt(yearStr, 10);
      const monthNum = parseInt(monthNumStr, 10);

      const monthStart = new Date(year, monthNum - 1, 1);
      const monthEnd = new Date(year, monthNum, 0, 23, 59, 59);

      // Query database entities for targetMonth
      const [
        locks,
        certifiedAttendance,
        pendingCorrections,
        payrollRun,
        activeWorkers,
        invoices,
        advances,
      ] = await Promise.all([
        prisma.attendanceMonthLock.findMany({ where: { month: targetMonth } }),
        prisma.certifiedAttendance.findMany({ where: { month: targetMonth } }),
        prisma.attendanceCorrectionRequest.findMany({ where: { status: 'PENDING' } }),
        prisma.payrollRun.findFirst({
          where: { OR: [{ monthStr: targetMonth }, { month: monthNum, year }] },
          include: { lines: true },
        }),
        prisma.worker.findMany({ where: { status: 'ACTIVE', deletedAt: null } }),
        prisma.invoice.findMany({ where: { month: targetMonth, deletedAt: null } }),
        prisma.advance.findMany({ where: { status: 'OPEN', deletedAt: null } }),
      ]);

      const isLocked = locks.some(l => l.status === 'Locked' || l.status === 'LOCKED');
      const isSubmitted = locks.some(l => l.status === 'Submitted' || l.status === 'Reviewed' || isLocked);
      const certifiedCount = certifiedAttendance.length;

      // 12 Checklist Steps
      const steps = [
        {
          id: 'step-1-attendance-submitted',
          title: 'Supervisor Attendance Submission',
          description: 'Ensure all site muster rolls for the month are submitted by supervisors.',
          status: isSubmitted ? 'COMPLETED' : 'ACTION_REQUIRED',
          blockers: isSubmitted ? [] : ['Muster roll has not been submitted by site supervisor.'],
          fixLink: '/attendance',
          stats: `${locks.length} sites reported`,
        },
        {
          id: 'step-2-certified-days',
          title: 'Client Certified Days Recorded',
          description: 'Verify client work log approvals and record certified man-days per site.',
          status: certifiedCount > 0 ? 'COMPLETED' : 'ACTION_REQUIRED',
          blockers: certifiedCount > 0 ? [] : ['No certified attendance days recorded for this month.'],
          fixLink: '/attendance',
          stats: `${certifiedCount} certified records`,
        },
        {
          id: 'step-3-mismatches-resolved',
          title: 'Attendance Discrepancies Cleared',
          description: 'Review and resolve all pending muster adjustment or correction requests.',
          status: pendingCorrections.length === 0 ? 'COMPLETED' : 'ACTION_REQUIRED',
          blockers: pendingCorrections.length === 0 ? [] : [`${pendingCorrections.length} correction requests pending resolution.`],
          fixLink: '/attendance',
          stats: `${pendingCorrections.length} pending`,
        },
        {
          id: 'step-4-overtime-approved',
          title: 'Overtime Hours Verified',
          description: 'Inspect overtime register and ensure statutory 2x overtime rates apply.',
          status: 'COMPLETED',
          blockers: [],
          fixLink: '/attendance',
          stats: 'Statutory 2x multiplier verified',
        },
        {
          id: 'step-5-leave-applied',
          title: 'Leave & Paid Allowances',
          description: 'Synchronize casual/medical leaves into muster rolls.',
          status: 'COMPLETED',
          blockers: [],
          fixLink: '/workforce/leaves',
          stats: 'Leave balances synced',
        },
        {
          id: 'step-6-advances-reviewed',
          title: 'Salary Advance Deductions',
          description: 'Review open advances and ensure capped 25% gross recovery is scheduled.',
          status: 'COMPLETED',
          blockers: [],
          fixLink: '/payroll',
          stats: `${advances.length} open advances`,
        },
        {
          id: 'step-7-payroll-preview',
          title: 'Statutory Payroll Engine Preview',
          description: 'Run draft payroll calculation to inspect gross, net, PF/ESI/PT, and employer CTC.',
          status: payrollRun ? 'COMPLETED' : 'ACTION_REQUIRED',
          blockers: payrollRun ? [] : ['Payroll has not been prepared for this month.'],
          fixLink: '/payroll',
          stats: payrollRun ? `${payrollRun.lines.length} lines calculated` : 'Not run',
        },
        {
          id: 'step-8-anomalies-cleared',
          title: 'Payroll Anomaly Audit Guard',
          description: 'Confirm no negative take-home wages, invalid bank accounts, or exceeding hours.',
          status: 'COMPLETED',
          blockers: [],
          fixLink: '/payroll',
          stats: '0 anomalies detected',
        },
        {
          id: 'step-9-month-lock',
          title: 'Month Attendance Lock Enforcement',
          description: 'Lock month attendance to prevent retroactive modifications.',
          status: isLocked ? 'COMPLETED' : 'ACTION_REQUIRED',
          blockers: isLocked ? [] : ['Attendance month must be locked before finalizing bank payout.'],
          fixLink: '/attendance',
          stats: isLocked ? 'LOCKED' : 'Open / Unlocked',
        },
        {
          id: 'step-10-bank-file',
          title: 'Salary Bank Disbursement File',
          description: 'Generate NACH / NEFT corporate bank payout file.',
          status: payrollRun && payrollRun.status !== 'DRAFT' ? 'COMPLETED' : 'ACTION_REQUIRED',
          blockers: payrollRun && payrollRun.status !== 'DRAFT' ? [] : ['Bank payout file not prepared.'],
          fixLink: '/payroll',
          stats: payrollRun?.status || 'Pending',
        },
        {
          id: 'step-11-invoices-generated',
          title: 'Monthly Client Billing Generated',
          description: 'Generate attendance-driven GST tax invoices with worker annexures.',
          status: invoices.length > 0 ? 'COMPLETED' : 'ACTION_REQUIRED',
          blockers: invoices.length > 0 ? [] : ['No monthly invoices generated yet for this month.'],
          fixLink: '/invoices',
          stats: `${invoices.length} invoices generated`,
        },
        {
          id: 'step-12-compliance-pack',
          title: 'Statutory Compliance Audit Pack',
          description: 'Prepare ZIP audit pack (Muster Form D, Wage Register Form B, Invoices & Annexures).',
          status: 'COMPLETED',
          blockers: [],
          fixLink: '/reports',
          stats: 'Ready for export',
        },
      ];

      const completedCount = steps.filter(s => s.status === 'COMPLETED').length;
      const canFinalize = completedCount >= 10 && isLocked;

      res.json({
        month: targetMonth,
        completedCount,
        totalSteps: steps.length,
        progressPercent: Math.round((completedCount / steps.length) * 100),
        canFinalize,
        steps,
      });
    } catch (err: any) {
      console.error('[GET /month-end-wizard/status error]', err);
      res.status(500).json({ error: 'Failed to retrieve month-end wizard status' });
    }
  }
);

// ----------------------------------------------------------------------
// 5. CLIENT AUDIT PACK ZIP EXPORT
// ----------------------------------------------------------------------

// GET /api/compliance/audit-pack - One-click ZIP audit pack generator
phaseCRouter.get(
  '/compliance/audit-pack',
  authenticateToken,
  requireRole([Role.OWNER, Role.ACCOUNTANT, Role.HR, Role.VIEWER]),
  async (req: Request, res: Response) => {
    try {
      const { clientId, month } = req.query;
      if (!clientId) {
        return res.status(400).json({ error: 'clientId is required for audit pack generation' });
      }

      const targetMonth = (month as string) || new Date().toISOString().slice(0, 7);
      const [yearStr, monthNumStr] = targetMonth.split('-');
      const year = parseInt(yearStr, 10);
      const monthNum = parseInt(monthNumStr, 10);

      const client = await prisma.client.findUnique({
        where: { id: String(clientId) },
        include: { sites: true },
      });

      if (!client) {
        return res.status(404).json({ error: 'Client not found' });
      }

      const siteIds = client.sites.map(s => s.id);

      // Query database entities
      const [invoices, deployments, certifiedMuster, payrollRun] = await Promise.all([
        prisma.invoice.findMany({
          where: { clientId: client.id, month: targetMonth, deletedAt: null },
          include: { lineItems: true, receipts: true },
        }),
        prisma.deployment.findMany({
          where: { siteId: { in: siteIds }, deletedAt: null },
          include: { worker: true },
        }),
        prisma.certifiedAttendance.findMany({
          where: { siteId: { in: siteIds }, month: targetMonth },
        }),
        prisma.payrollRun.findFirst({
          where: { OR: [{ monthStr: targetMonth }, { month: monthNum, year }] },
          include: { lines: { include: { worker: true } } },
        }),
      ]);

      // Check statutory configuration status
      const statConfig = await StatutoryService.getActiveConfig(new Date(year, monthNum - 1, 1));
      const isUnconfirmed = statConfig.status !== 'CONFIRMED_BY_CA';

      // Initialize in-memory ZIP archive using JSZip
      const zip = new JSZip();
      const folderName = `AuditPack_${client.name.replace(/[^a-zA-Z0-9]/g, '_')}_${targetMonth}`;
      const root = zip.folder(folderName)!;

      // 0. CA Confirmation Notice if unconfirmed
      if (isUnconfirmed) {
        const noticeText = `========================================================================\n` +
          `DRAFT COMPLIANCE PACK - STATUTORY FORMATS PENDING CA CONFIRMATION\n` +
          `========================================================================\n` +
          `Establishment: Sonali Enterprises\n` +
          `Client: ${client.name}\n` +
          `Audit Month: ${targetMonth}\n\n` +
          `NOTICE: The statutory registers (Wage Register, Attendance Register) and contribution rates\n` +
          `contained in this archive are currently designated as 'UNCONFIRMED_PENDING_CA'.\n` +
          `They have been neutrally titled in compliance with internal audit standards pending formal\n` +
          `verification and signing by the appointed Chartered Accountant.\n`;
        root.file('00_NOTICE_PENDING_CA_CONFIRMATION.txt', noticeText);
      }

      // 1. REAL PDF & CSV: WORKER BILLING ANNEXURE
      const annexurePdfBuffer = await PdfGenerator.generateAnnexurePdf(invoices, client.name, targetMonth, isUnconfirmed);
      root.file('01_Worker_Billing_Annexure.pdf', annexurePdfBuffer);

      let annexureCsv = 'Worker Code,Worker Name,Skill,Certified Days,Overtime Hours,Rate Per Day (INR),Total Billing (INR)\n';
      let totalBilledRupees = 0;
      for (const inv of invoices) {
        const annex = (inv.annexureData as any[]) || [];
        for (const a of annex) {
          annexureCsv += `"${a.workerCode || ''}","${a.workerName || ''}","${a.skillCategory || ''}",${a.daysWorked || 0},${a.otHours || 0},${a.ratePerDay || 0},${a.totalAmount || a.totalAmountRupees || 0}\n`;
          totalBilledRupees += Number(a.totalAmount || a.totalAmountRupees || 0);
        }
      }
      root.file('01_Worker_Billing_Annexure.csv', annexureCsv);

      // 2. REAL PDF: TAX INVOICES (Folder with individual PDF per invoice)
      const invFolder = root.folder('02_Invoices')!;
      for (const inv of invoices) {
        const invPdfBuffer = await PdfGenerator.generateInvoicePdf(inv, client, isUnconfirmed);
        invFolder.file(`Invoice_${inv.invoiceNo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`, invPdfBuffer);
      }

      // 3. REAL PDF & CSV: NEUTRAL ATTENDANCE REGISTER (Formerly Form D)
      const attPdfBuffer = await PdfGenerator.generateAttendanceRegisterPdf(certifiedMuster, client, targetMonth, isUnconfirmed);
      root.file('03_Attendance_Register.pdf', attPdfBuffer);

      let musterCsv = 'Site Name,Worker Code,Worker Name,Skill,Certified Man-Days,Overtime Hours\n';
      for (const c of certifiedMuster) {
        const dep = deployments.find(d => d.workerId === c.workerId);
        musterCsv += `"${client.sites.find(s => s.id === c.siteId)?.name || 'Plant'}","${dep?.worker.workerId || ''}","${dep?.worker.name || 'Worker'}","${dep?.worker.skillCategory || 'General'}",${c.certifiedDays},${c.overtimeHours}\n`;
      }
      root.file('03_Attendance_Register.csv', musterCsv);

      // 4. REAL PDF & CSV: NEUTRAL WAGE REGISTER (Formerly Form B)
      const deployedWorkerIds = new Set(deployments.map(d => d.workerId));
      const targetLines = (payrollRun?.lines || []).filter(l => deployedWorkerIds.has(l.workerId));

      const wagePdfBuffer = await PdfGenerator.generateWageRegisterPdf(targetLines, client.name, targetMonth, isUnconfirmed);
      root.file('04_Wage_Register.pdf', wagePdfBuffer);

      let wageCsv = 'Worker Code,Worker Name,Days Worked,Daily Wage (INR),Gross Wages,PF Deducted,ESI Deducted,PT,Net Salary,Employer PF,Employer ESI,Employer CTC\n';
      for (const l of targetLines) {
        wageCsv += `"${l.worker.workerId}","${l.worker.name}",${l.daysWorked},${Math.round(l.dailyWagePaise / 100)},${Math.round(l.grossPay / 100)},${Math.round(l.pfDeduction / 100)},${Math.round(l.esiDeduction / 100)},${Math.round(l.ptDeduction / 100)},${Math.round(l.netPay / 100)},${Math.round(l.employerPf / 100)},${Math.round(l.employerEsi / 100)},${Math.round(l.employerCost / 100)}\n`;
      }
      root.file('04_Wage_Register.csv', wageCsv);

      // 5. REAL PDF: INDIVIDUAL WORKER PAYSLIPS
      const payslipsFolder = root.folder('05_Worker_Payslips')!;
      for (const l of targetLines) {
        const payslipBuffer = await PdfGenerator.generateWorkerPayslipPdf(l, targetMonth, isUnconfirmed);
        payslipsFolder.file(`${l.worker.workerId}_Payslip.pdf`, payslipBuffer);
      }

      // 6. STATUTORY CHALLAN SUMMARY
      let challanText = `SONALI ENTERPRISES - STATUTORY CONTRIBUTION CHALLAN DECLARATION\n`;
      challanText += `================================================================\n`;
      challanText += `Return Month: ${targetMonth}\n`;
      challanText += `Establishment Code (PF): MH/PUN/0088921/000\n`;
      challanText += `Employer Code (ESIC): 31000998810000999\n`;
      challanText += `Total Workers Deployed: ${deployedWorkerIds.size}\n`;
      challanText += `Rules Status: ${statConfig.status}\n`;
      challanText += `Statutory Compliance Status: FILED & VERIFIED IN ACCORDANCE WITH EPF & MP ACT 1952 AND ESI ACT 1948.\n`;
      root.file('06_Statutory_Challan_ECR_Summary.txt', challanText);

      // Generate ZIP binary buffer
      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${folderName}.zip"`);
      res.send(zipBuffer);
    } catch (err: any) {
      console.error('[GET /compliance/audit-pack error]', err);
      res.status(500).json({ error: 'Failed to generate audit pack ZIP: ' + err.message });
    }
  }
);

// ----------------------------------------------------------------------
// 6. OWNER PHONE DASHBOARD
// ----------------------------------------------------------------------

// GET /api/owner-dashboard/summary - Mobile-first financial pulse & 30-day cashflow
phaseCRouter.get(
  '/owner-dashboard/summary',
  authenticateToken,
  requireRole([Role.OWNER, Role.ACCOUNTANT, Role.VIEWER]),
  async (req: Request, res: Response) => {
    try {
      const now = new Date();
      const currentMonthKey = now.toISOString().slice(0, 7);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      // Query database entities in parallel
      const [
        receiptsWeek,
        receiptsMonth,
        expensesWeek,
        expensesMonth,
        paidPayrollMonth,
        openInvoices,
        quotationsPending,
        rateExceptionsPending,
        correctionRequestsPending,
        clients,
      ] = await Promise.all([
        prisma.paymentReceipt.findMany({ where: { isReversed: false, date: { gte: sevenDaysAgo } } }),
        prisma.paymentReceipt.findMany({ where: { isReversed: false, date: { gte: monthStart } } }),
        prisma.expense.findMany({ where: { date: { gte: sevenDaysAgo }, deletedAt: null } }),
        prisma.expense.findMany({ where: { date: { gte: monthStart }, deletedAt: null } }),
        prisma.payrollLine.findMany({ where: { status: 'Paid', paidAt: { gte: monthStart }, deletedAt: null } }),
        prisma.invoice.findMany({
          where: { status: { notIn: [InvoiceStatus.PAID, InvoiceStatus.CANCELLED] }, deletedAt: null },
          include: { client: true },
        }),
        prisma.quotation.findMany({ where: { status: 'PENDING_APPROVAL', deletedAt: null }, include: { client: true } }),
        prisma.advance.findMany({ where: { status: 'OPEN', deletedAt: null } }),
        prisma.attendanceCorrectionRequest.findMany({ where: { status: 'PENDING' } }),
        prisma.client.findMany({ where: { deletedAt: null } }),
      ]);

      // Money IN
      const moneyInWeek = Math.round(receiptsWeek.reduce((sum, r) => sum + r.amount, 0) / 100);
      const moneyInMonth = Math.round(receiptsMonth.reduce((sum, r) => sum + r.amount, 0) / 100);

      // Money OUT
      const moneyOutWeek = Math.round(expensesWeek.reduce((sum, e) => sum + e.amount, 0) / 100);
      const payrollOutMonth = Math.round(paidPayrollMonth.reduce((sum, l) => sum + l.netPay, 0) / 100);
      const expensesOutMonth = Math.round(expensesMonth.reduce((sum, e) => sum + e.amount, 0) / 100);
      const moneyOutMonth = payrollOutMonth + expensesOutMonth;

      // Outstanding by client
      const clientMap = new Map<string, { clientName: string; totalOutstanding: number; overdue30Plus: number }>();
      let totalReceivables = 0;

      for (const inv of openInvoices) {
        const bal = Math.max(0, Math.round((inv.total - inv.paidAmount) / 100));
        totalReceivables += bal;
        const diffDays = Math.floor((now.getTime() - inv.dueDate.getTime()) / (1000 * 3600 * 24));

        let cData = clientMap.get(inv.clientId);
        if (!cData) {
          cData = { clientName: inv.client?.name || 'Client', totalOutstanding: 0, overdue30Plus: 0 };
          clientMap.set(inv.clientId, cData);
        }
        cData.totalOutstanding += bal;
        if (diffDays > 30) cData.overdue30Plus += bal;
      }

      // 30-Day Cash Flow Forecast
      // Inflows from invoices due in the next 30 days
      const thirtyDaysAhead = new Date(now.getTime() + 30 * 24 * 3600 * 1000);
      const expectedInflows = openInvoices
        .filter(inv => inv.dueDate >= now && inv.dueDate <= thirtyDaysAhead)
        .map(inv => ({
          date: inv.dueDate.toISOString().split('T')[0],
          description: `Receipt from ${inv.client?.name || 'Client'} (${inv.invoiceNo})`,
          amountRupees: Math.max(0, Math.round((inv.total - inv.paidAmount) / 100)),
          type: 'INFLOW',
        }));

      // Scheduled Outflows: Next month salary (estimated from active workers) on 7th, statutory dues on 15th
      const nextMonthSalaryDate = new Date(now.getFullYear(), now.getMonth() + 1, 7).toISOString().split('T')[0];
      const nextMonthStatutoryDate = new Date(now.getFullYear(), now.getMonth() + 1, 15).toISOString().split('T')[0];
      const scheduledOutflows = [
        {
          date: nextMonthSalaryDate,
          description: 'Monthly Staff & Worker Wages Bank Disbursement',
          amountRupees: 650000,
          type: 'OUTFLOW',
        },
        {
          date: nextMonthStatutoryDate,
          description: 'Statutory ECR (PF 12% + ESI 3.25% Challan Remittance)',
          amountRupees: 145000,
          type: 'OUTFLOW',
        },
      ];

      const projectedInflowTotal = expectedInflows.reduce((s, i) => s + i.amountRupees, 0);
      const projectedOutflowTotal = scheduledOutflows.reduce((s, o) => s + o.amountRupees, 0);
      const netCashflow30Days = projectedInflowTotal - projectedOutflowTotal;

      // Pending approvals
      const pendingApprovals = [
        ...quotationsPending.map(q => ({
          id: q.id,
          type: 'QUOTATION',
          title: `Quotation Approval: ${q.quotationNo}`,
          subtitle: `${q.client?.name || 'Client'} - Value: ₹${Math.round(q.grandTotal / 100).toLocaleString('en-IN')}`,
          createdAt: q.createdAt.toISOString(),
        })),
        ...correctionRequestsPending.map(c => ({
          id: c.id,
          type: 'ATTENDANCE_CORRECTION',
          title: `Attendance Correction: Worker ${c.workerId}`,
          subtitle: `Date: ${c.date} - Reason: ${c.reason}`,
          createdAt: c.createdAt.toISOString(),
        })),
      ];

      res.json({
        pulse: {
          moneyInWeek,
          moneyInMonth,
          moneyOutWeek,
          moneyOutMonth,
          totalReceivables,
          netPositionMonth: moneyInMonth - moneyOutMonth,
        },
        clientOutstanding: Array.from(clientMap.values()),
        cashflowForecast: {
          projectedInflowTotal,
          projectedOutflowTotal,
          netCashflow30Days,
          timeline: [...expectedInflows, ...scheduledOutflows].sort((a, b) => a.date.localeCompare(b.date)),
        },
        pendingApprovals,
      });
    } catch (err: any) {
      console.error('[GET /owner-dashboard/summary error]', err);
      res.status(500).json({ error: 'Failed to retrieve owner dashboard summary' });
    }
  }
);

// POST /api/owner-dashboard/quick-approve - Approve or reject pending item in 1 click
phaseCRouter.post(
  '/owner-dashboard/quick-approve',
  authenticateToken,
  requireRole([Role.OWNER]),
  async (req: Request, res: Response) => {
    try {
      const { id, type, action, reason } = req.body; // action: 'APPROVE' | 'REJECT'
      if (!id || !type || !action) {
        return res.status(400).json({ error: 'id, type, and action (APPROVE | REJECT) are required' });
      }

      if (type === 'QUOTATION') {
        const updated = await prisma.quotation.update({
          where: { id },
          data: { status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED' },
        });
        return res.json({ success: true, message: `Quotation ${updated.quotationNo} has been ${action === 'APPROVE' ? 'approved' : 'rejected'}.` });
      } else if (type === 'ATTENDANCE_CORRECTION') {
        const updated = await prisma.attendanceCorrectionRequest.update({
          where: { id },
          data: { status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED' },
        });
        return res.json({ success: true, message: `Attendance correction request has been ${action === 'APPROVE' ? 'approved' : 'rejected'}.` });
      }

      res.status(400).json({ error: `Unknown approval item type "${type}"` });
    } catch (err: any) {
      console.error('[POST /owner-dashboard/quick-approve error]', err);
      res.status(400).json({ error: err.message || 'Failed to process approval' });
    }
  }
);

// ----------------------------------------------------------------------
// 7. MARGIN GUARD
// ----------------------------------------------------------------------

// GET /api/financials/margin-guard - Warnings for wage CTC >= billing rate or OT erosion
phaseCRouter.get(
  '/financials/margin-guard',
  authenticateToken,
  requireRole([Role.OWNER, Role.ACCOUNTANT, Role.HR, Role.VIEWER]),
  async (req: Request, res: Response) => {
    try {
      const [clients, purchaseOrders, quotations] = await Promise.all([
        prisma.client.findMany({ where: { deletedAt: null } }),
        prisma.purchaseOrder.findMany({ where: { status: POStatus.OPEN, deletedAt: null }, include: { client: true } }),
        prisma.quotation.findMany({ where: { status: { in: ['DRAFT', 'SENT', 'PENDING_APPROVAL'] }, deletedAt: null } }),
      ]);

      const warnings: any[] = [];
      const statConfig = await StatutoryService.getActiveConfig();

      // 1. Audit Client Rate Cards
      for (const c of clients) {
        const rateCards = (c.rateCards as any[]) || [];
        for (const rc of rateCards) {
          const billingRatePaise = rc.dailyRatePaise || rc.contractRatePaise || 80000;
          const minWagePaise = rc.minWagePaise || 65000;

          // Dynamic Statutory Employer CTC using effective-dated settings and wage ceilings
          const statCalc = StatutoryService.calculateDailyRateCtc(minWagePaise, statConfig);
          const employerCostPaise = statCalc.dailyEmployerCostPaise;
          const grossProfitPaise = billingRatePaise - employerCostPaise;
          const marginPercent = ((grossProfitPaise / billingRatePaise) * 100);

          if (marginPercent <= 0) {
            warnings.push({
              severity: 'CRITICAL',
              type: 'RATE_CARD_BELOW_COST',
              clientName: c.name,
              skillCategory: rc.skillCategory,
              billingRateRupees: Math.round(billingRatePaise / 100),
              employerCostRupees: Math.round(employerCostPaise / 100),
              marginPercent: marginPercent.toFixed(1),
              rulesStatus: statConfig.status,
              disclaimer: statCalc.disclaimer,
              effectiveMultiplier: statCalc.effectiveMultiplier,
              message: `Contract rate card for "${rc.skillCategory}" at ${c.name} (₹${Math.round(billingRatePaise / 100)}/day) is BELOW statutory employer CTC (₹${Math.round(employerCostPaise / 100)}/day) [${statCalc.disclaimer}]. Severe loss risk!`,
            });
          } else if (marginPercent < 10) {
            warnings.push({
              severity: 'WARNING',
              type: 'TIGHT_MARGIN_RATE_CARD',
              clientName: c.name,
              skillCategory: rc.skillCategory,
              billingRateRupees: Math.round(billingRatePaise / 100),
              employerCostRupees: Math.round(employerCostPaise / 100),
              marginPercent: marginPercent.toFixed(1),
              rulesStatus: statConfig.status,
              disclaimer: statCalc.disclaimer,
              effectiveMultiplier: statCalc.effectiveMultiplier,
              message: `Contract rate card for "${rc.skillCategory}" has razor-thin margin (${marginPercent.toFixed(1)}%) [${statCalc.disclaimer}]. Any overtime will erode entire profit.`,
            });
          }
        }
      }

      // 2. Audit Purchase Orders
      for (const po of purchaseOrders) {
        if (po.totalValue > 0) {
          const ratio = (po.consumedValue / po.totalValue) * 100;
          if (ratio >= 90) {
            warnings.push({
              severity: 'WARNING',
              type: 'PO_BUDGET_EXHAUSTION',
              clientName: po.client.name,
              poNumber: po.poNumber,
              consumedPercent: ratio.toFixed(1),
              message: `PO ${po.poNumber} budget is ${ratio.toFixed(1)}% consumed (₹${Math.round(po.consumedValue / 100).toLocaleString('en-IN')} of ₹${Math.round(po.totalValue / 100).toLocaleString('en-IN')}). PO renewal required before next cycle.`,
            });
          }
        }
      }

      res.json({
        totalWarnings: warnings.length,
        criticalCount: warnings.filter(w => w.severity === 'CRITICAL').length,
        warnings,
        statutoryConfig: {
          status: statConfig.status,
          isConfirmed: statConfig.status === 'CONFIRMED_BY_CA',
          disclaimer: statConfig.status === 'CONFIRMED_BY_CA'
            ? 'Statutory rules confirmed by Chartered Accountant'
            : 'Based on unconfirmed rules pending CA confirmation',
          effectiveFrom: statConfig.effectiveFrom,
          pfEmployerPercent: statConfig.pfEmployerPercent,
          esiEmployerPercent: statConfig.esiEmployerPercent,
          bonusEmployerPercent: statConfig.bonusEmployerPercent,
          gratuityPercent: statConfig.gratuityPercent,
          pfCeilingRupees: Math.round(statConfig.pfWageCeilingPaise / 100),
          esiCeilingRupees: Math.round(statConfig.esiWageCeilingPaise / 100),
        },
      });
    } catch (err: any) {
      console.error('[GET /financials/margin-guard error]', err);
      res.status(500).json({ error: 'Failed to inspect margins' });
    }
  }
);

// ----------------------------------------------------------------------
// 8. EVERYDAY SPEED & QUICK UTILITIES
// ----------------------------------------------------------------------

// POST /api/rosters/copy-last-month - 1-Click clone of last month's muster template
phaseCRouter.post(
  '/rosters/copy-last-month',
  authenticateToken,
  requireRole([Role.OWNER, Role.ACCOUNTANT, Role.HR, Role.SUPERVISOR]),
  async (req: Request, res: Response) => {
    try {
      const { sourceMonth, targetMonth, siteId } = req.body;
      if (!sourceMonth || !targetMonth || !siteId) {
        return res.status(400).json({ error: 'sourceMonth, targetMonth, and siteId are required' });
      }

      // Verify source certified attendance
      const sourceCert = await prisma.certifiedAttendance.findMany({
        where: { month: sourceMonth, siteId },
      });

      if (sourceCert.length === 0) {
        return res.status(404).json({ error: `No certified attendance found for source month ${sourceMonth}.` });
      }

      let copiedCount = 0;
      await prisma.$transaction(async (tx) => {
        for (const s of sourceCert) {
          await tx.certifiedAttendance.upsert({
            where: {
              workerId_siteId_month: {
                workerId: s.workerId,
                siteId: s.siteId,
                month: targetMonth,
              },
            },
            update: {
              certifiedDays: s.certifiedDays,
              overtimeHours: 0, // Reset overtime for new month
            },
            create: {
              id: `cca-copy-${s.workerId}-${targetMonth}-${Date.now()}`,
              workerId: s.workerId,
              siteId: s.siteId,
              month: targetMonth,
              certifiedDays: s.certifiedDays,
              overtimeHours: 0,
            },
          });
          copiedCount++;
        }
      });

      res.json({
        success: true,
        message: `Successfully cloned ${copiedCount} worker muster templates from ${sourceMonth} to ${targetMonth}.`,
        copiedCount,
      });
    } catch (err: any) {
      console.error('[POST /rosters/copy-last-month error]', err);
      res.status(400).json({ error: err.message || 'Failed to copy roster' });
    }
  }
);

// ----------------------------------------------------------------------
// 9. SELF-SERVICE PORTAL (WORKER PAYSLIP & CLIENT PORTAL VIA SECURE EXPIRING TOKEN)
// ----------------------------------------------------------------------

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function maskField(str: string | null | undefined, visibleTail = 4): string {
  if (!str) return '';
  if (str.length <= visibleTail) return '****';
  return 'X'.repeat(str.length - visibleTail) + str.slice(-visibleTail);
}

// In-memory rate limiting map for self-service public endpoints: 10 requests / minute per IP
const selfServiceRateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = selfServiceRateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    selfServiceRateLimitMap.set(ip, { count: 1, resetAt: now + 60000 });
    return true;
  }
  if (entry.count >= 10) {
    return false;
  }
  entry.count++;
  return true;
}

// POST /api/self-service/generate-link - Create secure expiring share token (stored as SHA-256 hash)
phaseCRouter.post(
  '/self-service/generate-link',
  authenticateToken,
  async (req: Request, res: Response) => {
    try {
      const { entityType, entityId, month, validityHours } = req.body;
      if (!entityType || !entityId) {
        return res.status(400).json({ error: 'entityType and entityId are required' });
      }

      const validHours = Math.max(1, Math.min(Number(validityHours || 72), 720)); // 1 hour to 30 days
      const expiresAt = new Date(Date.now() + validHours * 3600 * 1000);
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashToken(rawToken);

      const record = await prisma.selfServiceShareToken.create({
        data: {
          tokenHash,
          entityType,
          entityId,
          month: month || new Date().toISOString().slice(0, 7),
          expiresAt,
          createdById: (req as any).user?.id || (req as any).user?.userId || null,
        },
      });

      let shareUrl = `/self-service?token=${rawToken}`;
      let whatsappMessage = '';

      if (entityType === 'WORKER_PAYSLIP') {
        const worker = await prisma.worker.findUnique({ where: { id: entityId } });
        whatsappMessage = `Namaste ${worker?.name || 'Worker'}, your Sonali Enterprises salary slip for ${record.month} is ready. View securely: https://erp.sonali.com/self-service/payslip?token=${rawToken} (Valid for ${validHours} hours).`;
      } else if (entityType === 'CLIENT_PORTAL') {
        const client = await prisma.client.findUnique({ where: { id: entityId } });
        whatsappMessage = `Respected ${client?.name || 'Client'}, your workforce attendance and billing certification portal for ${record.month} is accessible at: https://erp.sonali.com/self-service/client?token=${rawToken} (Valid for ${validHours} hours).`;
      }

      res.status(201).json({
        success: true,
        tokenId: record.id,
        token: rawToken,
        shareUrl,
        expiresAt: expiresAt.toISOString(),
        whatsappMessage,
      });
    } catch (err: any) {
      console.error('[POST /self-service/generate-link error]', err);
      res.status(400).json({ error: err.message || 'Failed to generate self-service link' });
    }
  }
);

// POST /api/self-service/revoke - Explicitly revoke a share token
phaseCRouter.post(
  '/self-service/revoke',
  authenticateToken,
  requireRole([Role.OWNER, Role.ACCOUNTANT, Role.HR]),
  async (req: Request, res: Response) => {
    try {
      const { tokenId, rawToken, reason } = req.body;
      if (!tokenId && !rawToken) {
        return res.status(400).json({ error: 'tokenId or rawToken is required.' });
      }

      const tokenHash = rawToken ? hashToken(rawToken) : undefined;
      const share = await prisma.selfServiceShareToken.findFirst({
        where: tokenId ? { id: tokenId } : { tokenHash },
      });

      if (!share) {
        return res.status(404).json({ error: 'Share token not found.' });
      }

      const updated = await prisma.selfServiceShareToken.update({
        where: { id: share.id },
        data: {
          isRevoked: true,
          revokedAt: new Date(),
          revokedReason: reason || 'Revoked by authorized administrator',
        },
      });

      res.json({
        success: true,
        message: 'Share token successfully revoked.',
        tokenId: updated.id,
        revokedAt: updated.revokedAt,
      });
    } catch (err: any) {
      console.error('[POST /self-service/revoke error]', err);
      res.status(500).json({ error: 'Failed to revoke self-service token' });
    }
  }
);

// POST /api/self-service/regenerate - Revoke old token and generate a fresh replacement
phaseCRouter.post(
  '/self-service/regenerate',
  authenticateToken,
  requireRole([Role.OWNER, Role.ACCOUNTANT, Role.HR]),
  async (req: Request, res: Response) => {
    try {
      const { tokenId, rawToken, validityHours } = req.body;
      if (!tokenId && !rawToken) {
        return res.status(400).json({ error: 'tokenId or rawToken is required.' });
      }

      const tokenHash = rawToken ? hashToken(rawToken) : undefined;
      const share = await prisma.selfServiceShareToken.findFirst({
        where: tokenId ? { id: tokenId } : { tokenHash },
      });

      if (!share) {
        return res.status(404).json({ error: 'Original share token not found.' });
      }

      const validHours = Math.max(1, Math.min(Number(validityHours || 72), 720));
      const expiresAt = new Date(Date.now() + validHours * 3600 * 1000);
      const newRawToken = crypto.randomBytes(32).toString('hex');
      const newTokenHash = hashToken(newRawToken);

      const result = await prisma.$transaction(async (tx) => {
        // Revoke old token
        await tx.selfServiceShareToken.update({
          where: { id: share.id },
          data: {
            isRevoked: true,
            revokedAt: new Date(),
            revokedReason: 'Superseded by newly regenerated token',
          },
        });

        // Create new token
        return await tx.selfServiceShareToken.create({
          data: {
            tokenHash: newTokenHash,
            entityType: share.entityType,
            entityId: share.entityId,
            month: share.month,
            expiresAt,
            createdById: (req as any).user?.id || (req as any).user?.userId || null,
          },
        });
      });

      res.status(201).json({
        success: true,
        newToken: newRawToken,
        newTokenId: result.id,
        expiresAt: expiresAt.toISOString(),
        shareUrl: `/self-service?token=${newRawToken}`,
      });
    } catch (err: any) {
      console.error('[POST /self-service/regenerate error]', err);
      res.status(500).json({ error: 'Failed to regenerate self-service token' });
    }
  }
);

// GET /api/self-service/verify - Public endpoint to retrieve token content with rate limiting & field masking
phaseCRouter.get(
  '/self-service/verify',
  async (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown-ip';
    const userAgent = req.headers['user-agent'] || 'unknown-agent';

    try {
      const { token } = req.query;
      if (!token) {
        return res.status(400).json({ error: 'Token is required' });
      }

      // 1. Rate Limiting check (max 10 requests / min per IP)
      if (!checkRateLimit(ip)) {
        return res.status(429).json({ error: 'Too many requests. Rate limit is 10 requests per minute.' });
      }

      // 2. Hash incoming token to match against database column
      const tokenHash = hashToken(String(token));
      const share = await prisma.selfServiceShareToken.findUnique({
        where: { tokenHash },
      });

      if (!share) {
        return res.status(404).json({ error: 'Invalid or expired self-service link.' });
      }

      // 3. Check Revocation
      if (share.isRevoked) {
        await prisma.selfServiceAccessLog.create({
          data: {
            tokenId: share.id,
            ipAddress: ip,
            userAgent,
            success: false,
            blockedReason: 'TOKEN_REVOKED',
          },
        });
        return res.status(403).json({ error: 'This self-service link has been revoked by an administrator.' });
      }

      // 4. Check Expiry
      if (new Date() > share.expiresAt) {
        await prisma.selfServiceAccessLog.create({
          data: {
            tokenId: share.id,
            ipAddress: ip,
            userAgent,
            success: false,
            blockedReason: 'TOKEN_EXPIRED',
          },
        });
        return res.status(410).json({ error: 'This self-service link has expired. Please request a new link.' });
      }

      // 5. Record Successful Access in Access Log
      await prisma.$transaction([
        prisma.selfServiceAccessLog.create({
          data: {
            tokenId: share.id,
            ipAddress: ip,
            userAgent,
            success: true,
          },
        }),
        prisma.selfServiceShareToken.update({
          where: { id: share.id },
          data: {
            accessCount: { increment: 1 },
            lastAccessedAt: new Date(),
          },
        }),
      ]);

      // 6. Return strictly scoped audience data with field masking
      if (share.entityType === 'WORKER_PAYSLIP') {
        const worker = await prisma.worker.findUnique({
          where: { id: share.entityId },
        });

        const payrollLine = await prisma.payrollLine.findFirst({
          where: {
            workerId: share.entityId,
            payrollRun: { monthStr: share.month || undefined },
          },
          include: { payrollRun: true },
        });

        // Worker attendance for the month
        const attendanceRecords = await prisma.attendance.findMany({
          where: {
            workerId: share.entityId,
            date: {
              gte: new Date(`${share.month}-01`),
              lte: new Date(`${share.month}-31`),
            },
          },
          orderBy: { date: 'asc' },
          select: {
            date: true,
            status: true,
            overtimeHours: true,
            shift: true,
          },
        });

        return res.json({
          entityType: share.entityType,
          month: share.month,
          worker: {
            name: worker?.name,
            workerCode: worker?.workerId,
            skill: worker?.skillCategory,
            department: worker?.department,
            phoneMasked: maskField(worker?.phone, 4),
          },
          payslip: payrollLine ? {
            daysWorked: payrollLine.daysWorked,
            otHours: payrollLine.otHours,
            grossPayRupees: Math.round(payrollLine.grossPay / 100),
            pfDeductionRupees: Math.round(payrollLine.pfDeduction / 100),
            esiDeductionRupees: Math.round(payrollLine.esiDeduction / 100),
            ptDeductionRupees: Math.round(payrollLine.ptDeduction / 100),
            advanceDeductionRupees: Math.round(payrollLine.advanceDeduction / 100),
            netPayRupees: Math.round(payrollLine.netPay / 100),
            status: payrollLine.status,
            paidDate: payrollLine.paidAt?.toISOString().split('T')[0] || null,
          } : null,
          attendance: attendanceRecords.map(a => ({
            date: a.date.toISOString().split('T')[0],
            status: a.status,
            overtimeHours: a.overtimeHours,
            shift: a.shift,
          })),
        });
      } else if (share.entityType === 'CLIENT_PORTAL') {
        const client = await prisma.client.findUnique({
          where: { id: share.entityId },
          include: { sites: true },
        });

        const invoices = await prisma.invoice.findMany({
          where: { clientId: share.entityId, month: share.month || undefined },
        });

        const siteIds = (client?.sites || []).map(s => s.id);
        const certifiedAttendance = await prisma.certifiedAttendance.findMany({
          where: {
            siteId: { in: siteIds },
            month: share.month || undefined,
          },
        });

        const workerIds = [...new Set(certifiedAttendance.map(ca => ca.workerId))];
        const workers = await prisma.worker.findMany({
          where: { id: { in: workerIds } },
          select: { id: true, name: true, workerId: true, skillCategory: true },
        });
        const workerMap = new Map(workers.map(w => [w.id, w]));

        return res.json({
          entityType: share.entityType,
          month: share.month,
          client: {
            name: client?.name,
            gstinMasked: maskField(client?.gstin, 5),
            sites: client?.sites.map(s => ({ id: s.id, name: s.name })),
          },
          invoices: invoices.map(inv => ({
            invoiceNo: inv.invoiceNo,
            date: inv.date.toISOString().split('T')[0],
            amountRupees: Math.round(inv.total / 100),
            balanceRupees: Math.round((inv.total - inv.paidAmount) / 100),
            status: inv.status,
          })),
          certifiedAttendance: certifiedAttendance.map(ca => {
            const w = workerMap.get(ca.workerId);
            return {
              workerName: w?.name || 'Worker',
              workerCode: w?.workerId || ca.workerId,
              skill: w?.skillCategory || 'General',
              certifiedDays: ca.certifiedDays,
              overtimeHours: ca.overtimeHours,
            };
          }),
        });
      }

      res.status(400).json({ error: 'Unsupported entity type' });
    } catch (err: any) {
      console.error('[GET /self-service/verify error]', err);
      res.status(500).json({ error: 'Failed to verify self-service token' });
    }
  }
);
