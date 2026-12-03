import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly usersUri = `${environment.api.uriv0}/user`;
  private readonly unitsUri = `${environment.api.uriv0}/Unit`;
  private readonly profilesUri = `${environment.api.uriv0}/profile`;
  private readonly advanceRequestsUri = `${environment.api.uriv0}/AdvanceRequest`;

  constructor(private readonly http: HttpClient) {}

  getUsersStats(): Observable<{
    total: number;
    active: number;
    inactive: number;
  }> {
    return this.http
      .get<any>(this.usersUri.concat('/paginated?skip=0&take=1000'))
      .pipe(
        map((response: any) => {
          const users = response?.data ?? response ?? [];
          const total = users.length;
          const active = users.filter((u: any) => u.isActive !== false).length;
          const inactive = total - active;
          return { total, active, inactive };
        }),
      );
  }

  getUnitsStats(): Observable<{ total: number }> {
    return this.http
      .get<any>(this.unitsUri.concat('/paged?skip=0&take=1000'))
      .pipe(
        map((response: any) => {
          const units = response?.data ?? response ?? [];
          return { total: units.length };
        }),
      );
  }

  getProfilesStats(): Observable<Array<{ name: string; count: number }>> {
    return this.http.get<any>(this.profilesUri).pipe(
      map((response: any) => {
        const profiles = response?.data ?? response ?? [];
        return profiles.map((p: any) => ({
          name: p.name ?? 'Unknown',
          count: p.userCount ?? p.users?.length ?? 0,
        }));
      }),
    );
  }

  getAdvanceRequestsByMonth(): Observable<{
    months: { name: string; exists: boolean }[];
    hasAdvanceRequest: boolean;
  }> {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();

    return this.http
      .get<any>(
        this.advanceRequestsUri.concat(
          `?skip=0&take=1000&requestYear=${currentYear}`,
        ),
      )
      .pipe(
        map((response: any) => {
          const requests = response?.data ?? response ?? [];
          const monthNames = [
            'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
          ];
          const monthFullNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December',
          ];

          const months = monthNames.map((name, index) => {
            const shortName = name;
            const fullName = monthFullNames[index];
            const hasRequest = requests.some((r: any) => {
              const requestedMonths = String(r?.requestedMonths ?? '');
              return (
                requestedMonths.includes(shortName) ||
                requestedMonths.includes(fullName)
              );
            });
            return { name: shortName, exists: !!hasRequest };
          });

          const currentMonthHasAdvanceRequest = months[currentMonth]?.exists ?? false;

          return { months, hasAdvanceRequest: currentMonthHasAdvanceRequest };
        }),
      );
  }

  getDashboardOverview(): Observable<{
    users: { total: number; active: number; inactive: number };
    units: { total: number };
    profiles: Array<{ name: string; count: number }>;
    advanceRequests: {
      months: { name: string; exists: boolean }[];
      hasAdvanceRequest: boolean;
    };
  }> {
    return forkJoin({
      users: this.getUsersStats(),
      units: this.getUnitsStats(),
      profiles: this.getProfilesStats(),
      advanceRequests: this.getAdvanceRequestsByMonth(),
    });
  }
}
