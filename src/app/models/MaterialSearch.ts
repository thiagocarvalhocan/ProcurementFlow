export interface MaterialSearch {
  skip: number;
  take: number;
  Description: string | null;
  sortBy?: string | null;
  sortDirection?: string | null;
}
