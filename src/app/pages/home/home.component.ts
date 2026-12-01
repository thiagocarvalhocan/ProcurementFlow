import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { ProgressBarModule } from 'primeng/progressbar';
import { TagModule } from 'primeng/tag';

import { UserPermissionService } from '../../services/user-permission.service';
import { DashboardService } from '../../services/dashboard.service';

import * as XLSX from 'xlsx';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    CardModule,
    ChartModule,
    ProgressBarModule,
    TagModule,
    RouterLink,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit {
  user: any;

  currentYear = new Date().getFullYear();

  currentMonth = new Date().getMonth();

  currentMonthName = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(
    new Date(),
  );

  // ==========================
  // USERS
  // ==========================

  totalUsers = 0;

  activeUsers = 0;

  inactiveUsers = 0;

  get activeUsersPercentage(): number {
    return this.totalUsers > 0
      ? Math.round((this.activeUsers / this.totalUsers) * 100)
      : 0;
  }

  get inactiveUsersPercentage(): number {
    return this.totalUsers > 0
      ? Math.round((this.inactiveUsers / this.totalUsers) * 100)
      : 0;
  }

  // ==========================
  // UNITS
  // ==========================

  totalUnits = 0;

  // ==========================
  // ADVANCE REQUEST
  // ==========================

  currentMonthHasAdvanceRequest = false;

  months = [
    { name: 'Jan', exists: false },
    { name: 'Feb', exists: false },
    { name: 'Mar', exists: false },
    { name: 'Apr', exists: false },
    { name: 'May', exists: false },
    { name: 'Jun', exists: false },
    { name: 'Jul', exists: false },
    { name: 'Aug', exists: false },
    { name: 'Sep', exists: false },
    { name: 'Oct', exists: false },
    { name: 'Nov', exists: false },
    { name: 'Dec', exists: false },
  ];

  // ==========================
  // PROFILES
  // ==========================

  profiles: Array<{
    name: string;
    count: number;
    percentage: number;
    icon: string;
    iconColor: string;
    iconBackground: string;
  }> = [];

  // ==========================
  // USERS CHART
  // ==========================

  usersChartData = {
    labels: ['Active', 'Inactive'],
    datasets: [
      {
        data: [0, 0],
        backgroundColor: ['#16A34A', '#BD2130'],
        hoverBackgroundColor: ['#15803D', '#a01a27'],
      },
    ],
  };

  usersChartOptions = {
    maintainAspectRatio: false,

    cutout: '65%',

    animation: {
      animateRotate: true,
      animateScale: true,
      duration: 1200,
      easing: 'easeOutQuart',
    },

    hover: {
      mode: 'nearest',
      intersect: true,
    },

    elements: {
      arc: {
        hoverOffset: 12,
        borderWidth: 0,
      },
    },

    plugins: {
      legend: {
        position: 'bottom',
      },

      datalabels: {
        color: '#FFFFFF',
        font: {
          weight: 'bold',
          size: 16,
        },
      },
    },
  };

  // ==========================
  // UNITS / PROCESSES
  // ==========================

  units: Array<{ name: string; processes: number; percentage: number }> = [];

  get totalActiveProcesses(): number {
    return this.units.reduce((total, unit) => total + unit.processes, 0);
  }

  processesByUnitChartData: any = {
    labels: [] as string[],
    datasets: [
      {
        label: `Active Processes (${this.currentYear})`,
        data: [] as number[],
      },
    ],
  };

  processesByUnitChartOptions = {
    responsive: true,

    maintainAspectRatio: false,

    plugins: {
      legend: {
        display: false,
      },
    },

    scales: {
      y: {
        beginAtZero: true,

        ticks: {
          precision: 0,
        },
      },
    },
  };

  constructor(
    private userPermissionService: UserPermissionService,
    private dashboardService: DashboardService,
  ) {
    this.user = this.userPermissionService.getCurrentUser();
  }

  ngOnInit(): void {
    this.getDashboardData();
  }

  private buildUnitsFromMock(): Array<{
    name: string;
    processes: number;
    percentage: number;
  }> {
    return [
      { name: 'Finance', processes: 0, percentage: 0 },
      { name: 'Procurement', processes: 0, percentage: 0 },
      { name: 'IT', processes: 0, percentage: 0 },
      { name: 'Human Resources', processes: 0, percentage: 0 },
      { name: 'Operations', processes: 0, percentage: 0 },
    ];
  }

  getDashboardData(): void {
    this.dashboardService.getDashboardOverview().subscribe({
      next: (overview) => {
        // Users
        this.totalUsers = overview.users.total;
        this.activeUsers = overview.users.active;
        this.inactiveUsers = overview.users.inactive;

        // Units
        this.totalUnits = overview.units.total;

        // Profiles
        const profileIcons: Record<string, { icon: string; iconColor: string; iconBackground: string }> = {
          'super administrator': { icon: 'pi-shield', iconColor: 'text-red-600', iconBackground: 'bg-red-50' },
          'procurement manager': { icon: 'pi-briefcase', iconColor: 'text-blue-600', iconBackground: 'bg-blue-50' },
          'procurement analyst': { icon: 'pi-check-circle', iconColor: 'text-green-600', iconBackground: 'bg-green-50' },
          'accountant': { icon: 'pi-user', iconColor: 'text-[#0F4C5C]', iconBackground: 'bg-cyan-50' },
          'read-only viewer': { icon: 'pi-eye', iconColor: 'text-gray-600', iconBackground: 'bg-gray-50' },
        };

        const totalProfileCount = overview.profiles.reduce(
          (sum, p) => sum + p.count,
          0,
        );
        this.profiles = overview.profiles.map((p) => {
          const style = profileIcons[p.name.toLowerCase()] ?? {
            icon: 'pi-users',
            iconColor: 'text-indigo-600',
            iconBackground: 'bg-indigo-50',
          };
          return {
            name: p.name,
            count: p.count,
            percentage: totalProfileCount > 0 ? Math.round((p.count / totalProfileCount) * 100) : 0,
            icon: style.icon,
            iconColor: style.iconColor,
            iconBackground: style.iconBackground,
          };
        });

        // Users Chart
        this.usersChartData = {
          labels: ['Active', 'Inactive'],
          datasets: [
            {
              data: [this.activeUsers, this.inactiveUsers],
              backgroundColor: ['#16A34A', '#BD2130'],
              hoverBackgroundColor: ['#15803D', '#a01a27'],
            },
          ],
        };

        // Advance Requests
        this.currentMonthHasAdvanceRequest =
          overview.advanceRequests.hasAdvanceRequest;
        this.months = overview.advanceRequests.months;

        // Units / Processes
        this.units = this.buildUnitsFromMock();
        this.processesByUnitChartData = {
          labels: this.units.map((unit) => unit.name),
          datasets: [
            {
              label: `Active Processes (${this.currentYear})`,
              data: this.units.map((unit) => unit.processes),
            },
          ],
        };
      },
      error: () => {
        // Keep default values if API fails
      },
    });
  }

  // ==========================
  // EXPORT USERS
  // ==========================

  exportUsers(): void {
    const users = [
      {
        Name: 'John Smith',
        Email: 'john@example.com',
        Profile: 'Administrator',
        Status: 'Active',
      },
      {
        Name: 'Maria Johnson',
        Email: 'maria@example.com',
        Profile: 'Manager',
        Status: 'Active',
      },
      {
        Name: 'Robert Brown',
        Email: 'robert@example.com',
        Profile: 'Requester',
        Status: 'Inactive',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(users);

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Users');

    XLSX.writeFile(workbook, `users-${this.currentYear}.xlsx`);
  }
}
