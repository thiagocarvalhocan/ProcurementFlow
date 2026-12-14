import { Feature } from '../BaseFeature';

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  employeeNumber: string;
  unitId: number;
  regionOfficeName: string;
  unitName: string;
  linkedToMonthlyRequest: boolean;
  features: Feature[];
  accessDeniedEmail: string;
  monthlyRequestAccountantUnitIds: number[];
}
