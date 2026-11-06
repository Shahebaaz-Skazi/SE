// ============================================================================
// COMPANY-APPROVED MEDICAL HOSPITAL REGISTRY
// Configurable registry for occupational health examination centers
// ============================================================================

import { ApprovedHospital } from './types';

export class HospitalRegistry {
  private hospitals: Map<string, ApprovedHospital> = new Map();

  constructor() {
    this.initializeDefaults();
  }

  private initializeDefaults() {
    const defaultHospitals: ApprovedHospital[] = [
      {
        id: 'hosp-abmh-1',
        name: 'Aditya Birla Memorial Hospital (Occupational Health)',
        code: 'ABMH-PUNE',
        location: 'Thergaon, Chinchwad, Pune - 411033',
        registrationNo: 'MMC/IND/2018/089',
        contactPhone: '+91 20 3071 7500',
        isActive: true,
      },
      {
        id: 'hosp-lok-1',
        name: 'Lokmanya Hospital Industrial Healthcare Division',
        code: 'LOK-NIGDI',
        location: 'Sector 27, Nigdi, Pimpri-Chinchwad - 411044',
        registrationNo: 'MMC/IND/2015/042',
        contactPhone: '+91 20 2765 6700',
        isActive: true,
      },
      {
        id: 'hosp-esic-1',
        name: 'ESIC Sub-District Occupational Hospital',
        code: 'ESIC-BHOSARI',
        location: 'MIDC Bhosari, Pune - 411026',
        registrationNo: 'GOI/ESIC/MH/012',
        contactPhone: '+91 20 2712 0180',
        isActive: true,
      },
      {
        id: 'hosp-sanj-1',
        name: 'Sanjeevan Industrial Health & Fitness Clinic',
        code: 'SANJ-PIMPRI',
        location: 'Near Pimpri Railway Station, Pune - 411018',
        registrationNo: 'MMC/IND/2021/118',
        contactPhone: '+91 20 2742 3311',
        isActive: true,
      },
    ];

    for (const h of defaultHospitals) {
      this.hospitals.set(h.id, h);
    }
  }

  public getAllHospitals(): ApprovedHospital[] {
    return Array.from(this.hospitals.values());
  }

  public getActiveHospitals(): ApprovedHospital[] {
    return Array.from(this.hospitals.values()).filter(h => h.isActive);
  }

  public getHospitalById(id: string): ApprovedHospital | undefined {
    return this.hospitals.get(id);
  }

  public isApprovedHospital(hospitalIdOrName: string): boolean {
    if (!hospitalIdOrName) return false;
    const clean = hospitalIdOrName.trim().toLowerCase();
    for (const h of this.hospitals.values()) {
      if (!h.isActive) continue;
      if (h.id.toLowerCase() === clean) return true;
      if (h.code.toLowerCase() === clean) return true;
      if (h.name.toLowerCase().includes(clean) || clean.includes(h.name.toLowerCase())) return true;
    }
    return false;
  }

  public addHospital(hospital: Omit<ApprovedHospital, 'id'>): ApprovedHospital {
    const id = `hosp-${Date.now()}`;
    const newHospital: ApprovedHospital = { ...hospital, id };
    this.hospitals.set(id, newHospital);
    return newHospital;
  }

  public updateHospitalStatus(id: string, isActive: boolean): ApprovedHospital | undefined {
    const h = this.hospitals.get(id);
    if (!h) return undefined;
    h.isActive = isActive;
    this.hospitals.set(id, h);
    return h;
  }
}

export const hospitalRegistry = new HospitalRegistry();
