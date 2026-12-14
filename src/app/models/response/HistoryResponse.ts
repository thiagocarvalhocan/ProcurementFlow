export interface HistoryResponse {
  occurrence: 'string';
  nameNewUserOwner: 'string';
  monthReference: 'string';
  registrationNewUserOwner: 'string';
  dateHourAction: 'string';
  
  action?: string;
  idOwnership?: number;
  ownerEmployeeId?: string;
  ownerName?: string;
  ownerRegistration?: string;
  unitId: number;
  unitName: string;
}
