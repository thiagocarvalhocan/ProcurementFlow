import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { ProgressBarModule } from 'primeng/progressbar';
import { TagModule } from 'primeng/tag';

import { UserPermissionService } from '../../services/user-permission.service';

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
export class HomeComponent {
  user: any;

  currentYear = new Date().getFullYear();

  currentMonth = new Date().getMonth();

  currentMonthName = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(
    new Date(),
  );

  // ==========================
  // USERS
  // ==========================

  totalUsers = 48;

  activeUsers = 39;

  inactiveUsers = 9;

  get activeUsersPercentage(): number {
    return Math.round((this.activeUsers / this.totalUsers) * 100);
  }

  get inactiveUsersPercentage(): number {
    return Math.round((this.inactiveUsers / this.totalUsers) * 100);
  }

  // ==========================
  // UNITS
  // ==========================

  totalUnits = 8;

  // ==========================
  // ADVANCE REQUEST
  // ==========================

  currentMonthHasAdvanceRequest = true;

  months = [
    { name: 'Jan', exists: true },
    { name: 'Feb', exists: true },
    { name: 'Mar', exists: false },
    { name: 'Apr', exists: true },
    { name: 'May', exists: true },
    { name: 'Jun', exists: false },
    { name: 'Jul', exists: true },
    { name: 'Aug', exists: true },
    { name: 'Sep', exists: false },
    { name: 'Oct', exists: true },
    { name: 'Nov', exists: true },
    { name: 'Dec', exists: false },
  ];

  // ==========================
  // PROFILES
  // ==========================

  profiles = [
    {
      name: 'Administrators',
      count: 4,
      percentage: 8,
      icon: 'pi-shield',
      iconColor: 'text-red-600',
      iconBackground: 'bg-red-50',
    },
    {
      name: 'Managers',
      count: 8,
      percentage: 17,
      icon: 'pi-briefcase',
      iconColor: 'text-blue-600',
      iconBackground: 'bg-blue-50',
    },
    {
      name: 'Approvers',
      count: 12,
      percentage: 25,
      icon: 'pi-check-circle',
      iconColor: 'text-green-600',
      iconBackground: 'bg-green-50',
    },
    {
      name: 'Requesters',
      count: 24,
      percentage: 50,
      icon: 'pi-user',
      iconColor: 'text-[#0F4C5C]',
      iconBackground: 'bg-cyan-50',
    },
  ];

  // ==========================
  // USERS CHART
  // ==========================

  usersChartData = {
    labels: ['Active', 'Inactive'],

    datasets: [
      {
        data: [this.activeUsers, this.inactiveUsers],
        backgroundColor: ['#16A34A', '#BD2130'],
        hoverBackgroundColor: ['#15803D', '#EA580C'],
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
        hoverOffset: 20,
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

  units = [
    {
      name: 'Finance',
      processes: 18,
      percentage: 90,
    },
    {
      name: 'Procurement',
      processes: 14,
      percentage: 70,
    },
    {
      name: 'IT',
      processes: 11,
      percentage: 55,
    },
    {
      name: 'Human Resources',
      processes: 8,
      percentage: 40,
    },
    {
      name: 'Operations',
      processes: 6,
      percentage: 30,
    },
  ];

  get totalActiveProcesses(): number {
    return this.units.reduce((total, unit) => total + unit.processes, 0);
  }

  processesByUnitChartData = {
    labels: this.units.map((unit) => unit.name),

    datasets: [
      {
        label: `Active Processes (${this.currentYear})`,

        data: this.units.map((unit) => unit.processes),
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

  constructor(private userPermissionService: UserPermissionService) {
    this.user = this.userPermissionService.getCurrentUser();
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
