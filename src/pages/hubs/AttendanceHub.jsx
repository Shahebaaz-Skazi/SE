import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Attendance from '../Attendance.jsx';
import SupervisorAttendance from '../SupervisorAttendance.jsx';
import AbsentDesk from '../AbsentDesk.jsx';
import OvertimeRoster from '../OvertimeRoster.jsx';
import LeaveManagement from '../LeaveManagement.jsx';
import GatePassTraining from '../GatePassTraining.jsx';
import NationalHolidayCalendar from '../NationalHolidayCalendar.jsx';
import { isSubtabAllowed } from '../../lib/subtabAccess';
import WorkspaceNavigation from '../../components/UI/WorkspaceNavigation.jsx';
import WorkflowGuide from '../../components/UI/WorkflowGuide.jsx';
import { CalendarDays, ClipboardCheck, Clock, LogIn, ShieldCheck, UserX } from 'lucide-react';

export default function AttendanceHub({ onNavigate, language, initialTab = 'attendance' }) {
  const { user } = useAuth();
  const role = user?.role || 'OWNER';

  const ALL_TABS = [
    { label: 'Daily Attendance', description: 'Muster & shifts', value: 'attendance', icon: ClipboardCheck, roles: ['OWNER', 'ACCOUNTANT', 'HR', 'SUPERVISOR', 'VIEWER'] },
    { label: 'Holiday Calendar', description: 'Sundays & national days', value: 'calendar', icon: CalendarDays, roles: ['OWNER', 'HR', 'SUPERVISOR', 'VIEWER'] },
    { label: 'Supervisor Attendance', description: 'Mobile site marking', value: 'mobile', icon: Clock, roles: ['OWNER', 'SUPERVISOR', 'HR'] },
    { label: 'Absent Today', description: 'Cover open absences', value: 'absent-desk', icon: UserX, roles: ['OWNER', 'SUPERVISOR', 'HR'] },
    { label: 'Shifts & Overtime', description: 'Rosters & OT', value: 'overtime', icon: CalendarDays, roles: ['OWNER', 'ACCOUNTANT', 'SUPERVISOR', 'HR'] },
    { label: 'Leave Requests', description: 'Time-off approvals', value: 'leaves', icon: LogIn, roles: ['OWNER', 'HR', 'SUPERVISOR'] },
    { label: 'Gate Pass & Safety', description: 'Gate & training checks', value: 'gatepass', icon: ShieldCheck, roles: ['OWNER', 'SUPERVISOR', 'HR'] },
  ];

  const tabOptions = ALL_TABS.filter(t => t.roles.includes(role) && isSubtabAllowed(user, 'attendance', t.value));
  const fallbackTab = tabOptions[0]?.value || 'attendance';

  const [tab, setTab] = useState(initialTab || fallbackTab);

  useEffect(() => {
    if (initialTab) {
      const isAllowed = tabOptions.some(t => t.value === initialTab);
      setTab(isAllowed ? initialTab : fallbackTab);
    }
  }, [initialTab, role]);

  const activeTabValue = tabOptions.some(t => t.value === tab) ? tab : fallbackTab;

  return (
    <div className="space-y-5">
      <WorkspaceNavigation title="Attendance" description="Record site attendance, manage exceptions, leave, overtime, and gate readiness." tabs={tabOptions} value={activeTabValue} onChange={setTab} />

      <WorkflowGuide
        title="Common attendance tasks"
        description="Mark the day first. Use the exception screens only when an attendance, leave, or shift problem needs attention."
        onNavigate={onNavigate}
        allowedTabs={tabOptions.map((option) => option.value)}
        steps={[
          { label: 'Mark today’s attendance', detail: 'Select the site and date, then record each worker. A locked date cannot be changed without the proper correction route.', page: 'attendance', tab: 'attendance' },
          { label: 'Fix missing attendance', detail: 'Open absent workers to identify who needs follow-up or replacement coverage.', page: 'attendance', tab: 'absent-desk' },
          { label: 'Check a holiday or Sunday', detail: 'Confirm whether the day is non-working before preparing attendance or payroll.', page: 'attendance', tab: 'calendar' },
        ]}
      />

      <div id={`workspace-panel-${activeTabValue}`} role="tabpanel" aria-live="polite">
        {activeTabValue === 'attendance' && <Attendance onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'calendar' && <NationalHolidayCalendar />}
        {activeTabValue === 'mobile' && <SupervisorAttendance onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'absent-desk' && <AbsentDesk onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'overtime' && <OvertimeRoster onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'leaves' && <LeaveManagement onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'gatepass' && <GatePassTraining onNavigate={onNavigate} language={language} />}
      </div>
    </div>
  );
}
