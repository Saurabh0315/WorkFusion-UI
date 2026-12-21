/** Configuration Type Data Model */
export interface ConfigTypeData {
  id: string;
  name: string;
  description?: string;
  type: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Paginated response type */
export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
