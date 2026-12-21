export interface EmployeeSummary {
  entityId: number;
  id: string;
  employeeId: string | null;
  name: string;
  email: string;
  departmentId: number | null;
  departmentName: string | null;
  designationId: number | null;
  designationName: string | null;
  roleId: number;
  roleName: string | null;
  joinedOn: string;
  isActive: boolean;
}

export interface EmployeeWrite {
  employeeId: string | null;
  name: string;
  email: string;
  roleId: number;
  departmentId: number | null;
  designationId: number | null;
  joinedOn: number;
  isActive: boolean;
  userActorId: number;
}
