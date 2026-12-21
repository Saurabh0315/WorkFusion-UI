import { AppDialogForm, AppErrorState, AppFormField, AppLoadingState, AppSelect, AppTextBox, useAppForm, useUiToast } from "@techraq/ui-react";
import { apiGet, apiPost, apiPut } from "@techraq-platform/platform";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import type { EmployeeSummary, EmployeeWrite } from "../model";

interface DropdownResponse {
  isSuccess: boolean;
  message: string | null;
  result: {
    data: { id: number; name: string }[];
    pageNumber: number;
    totalPages: number;
  } | null;
}

interface WriteResponse {
  isSuccess: boolean;
  message: string | null;
}

interface RolesResponse {
  isSuccess: boolean;
  message: string | null;
  result: { roleId: number; roleName: string }[] | null;
}

type Option = { value: string; label: string };

// Temporary until the signed-in user's numeric ID is available.
const ACTOR_USER_ID = 1;

async function loadOptions(type: string): Promise<Option[]> {
  const options: Option[] = [];
  for (let pageNumber = 1; ; pageNumber++) {
    const response = await apiGet<DropdownResponse>(`/common/getalldropdowns?type=${encodeURIComponent(type)}&pageNumber=${pageNumber}&pageSize=100`);
    if (!response.isSuccess) {
      if (pageNumber === 1 && response.message === "No data found.") return [];
      throw new Error(response.message || `Could not load ${type} options.`);
    }
    const page = response.result;
    if (!page || !Array.isArray(page.data) || page.data.length === 0 || page.pageNumber !== pageNumber ||
        !Number.isSafeInteger(page.totalPages) || page.totalPages < pageNumber) {
      throw new Error(`The ${type} options response is invalid.`);
    }
    options.push(...page.data.map(({ id, name }) => ({ value: String(id), label: name })));
    if (pageNumber >= page.totalPages) return options;
  }
}

async function loadRoles(): Promise<Option[]> {
  const response = await apiGet<RolesResponse>("/hyrio/Employees/GetRoles");
  if (!response.isSuccess || !Array.isArray(response.result)) {
    throw new Error(response.message || "Could not load roles.");
  }
  return response.result.map(({ roleId, roleName }) => ({ value: String(roleId), label: roleName }));
}

function withCurrentOption(options: Option[], id: number | null, name: string | null): Option[] {
  if (id === null || options.some((option) => option.value === String(id))) return options;
  return [...options, { value: String(id), label: name || `Current value (ID ${id})` }];
}

const requiredOption = (label: string) => z.string().nullable().refine(
  (value) => value !== null && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)),
  `${label}: select a ${label.toLowerCase()}.`,
);

const schema = z.object({
  employeeId: z.string().trim().min(1, "Code: enter a code."),
  name: z.string().trim().min(1, "Name: enter a name."),
  email: z.string().trim().email("Email: enter a valid email address."),
  roleId: requiredOption("Role"),
  departmentId: requiredOption("Designation"),
  designationId: requiredOption("Department"),
});
type Values = z.infer<typeof schema>;

export function EmployeeForm({ employee, onClose }: { employee: EmployeeSummary | null; onClose: () => void }) {
  const toast = useUiToast();
  const queryClient = useQueryClient();
  const options = useQuery({
    queryKey: ["employee-form-options"],
    queryFn: async () => {
      const [departments, designations, roles] = await Promise.all([loadOptions("Department"), loadOptions("Designation"), loadRoles()]);
      return { departments, designations, roles };
    },
  });
  const save = useMutation({
    mutationFn: async (body: EmployeeWrite) => {
      const response = employee
        ? await apiPut<WriteResponse>(`/hyrio/Employees/UpdateEmployee/${employee.entityId}`, body)
        : await apiPost<WriteResponse>("/hyrio/Employees/AddEmployee", body);
      if (!response.isSuccess) throw new Error(response.message || "The user could not be saved.");
    },
  });

  const form = useAppForm<Values>({
    id: "employee-form",
    schema: employee && !employee.employeeId?.trim() ? schema.extend({ employeeId: z.string() }) : schema,
    disabled: options.isPending || options.isError,
    defaultValues: {
      employeeId: employee?.employeeId ?? "",
      name: employee?.name ?? "",
      email: employee?.email ?? "",
      roleId: employee ? String(employee.roleId) : null,
      departmentId: employee?.departmentId == null ? null : String(employee.departmentId),
      designationId: employee?.designationId == null ? null : String(employee.designationId),
    },
    onSubmit: async (values) => {
      await save.mutateAsync({
        employeeId: employee ? employee.employeeId : values.employeeId,
        name: values.name,
        email: employee ? employee.email : values.email,
        roleId: Number(values.roleId),
        departmentId: values.departmentId ? Number(values.departmentId) : null,
        designationId: values.designationId ? Number(values.designationId) : null,
        joinedOn: ACTOR_USER_ID,
        isActive: employee?.isActive ?? true,
        userActorId: ACTOR_USER_ID,
      });
      void queryClient.invalidateQueries({ queryKey: ["hyrio-employees"] });
      toast.success(employee ? "User updated." : "User added.");
    },
  });

  // The API stores Department choices in designationId and Designation choices in departmentId.
  const departments = withCurrentOption(options.data?.departments ?? [], employee?.designationId ?? null, employee?.departmentName ?? null);
  const designations = withCurrentOption(options.data?.designations ?? [], employee?.departmentId ?? null, employee?.designationName ?? null);
  const roles = withCurrentOption(options.data?.roles ?? [], employee?.roleId ?? null, employee?.roleName ?? null);

  return (
    <AppDialogForm open onOpenChange={(open) => { if (!open) onClose(); }} title={employee ? "Edit user" : "Add user"} form={form} size="lg" layout="horizontal" submitLabel={employee ? "Save changes" : "Add user"}>
      {options.isPending && <AppFormField><AppLoadingState label="Loading user options..." /></AppFormField>}
      {options.isError && <AppFormField><AppErrorState error={options.error} title="Could not load user options" onRetry={() => void options.refetch()} /></AppFormField>}
      <AppFormField size={6}><AppTextBox {...form.field.text("employeeId")} inputType="text" label="Code" disabled={!!employee || form.disabled} required={!employee || !!employee.employeeId?.trim()} helperText={employee && !employee.employeeId?.trim() ? "No code is assigned to this user." : undefined} /></AppFormField>
      <AppFormField size={6}><AppTextBox {...form.field.text("name")} inputType="text" label="Name" required /></AppFormField>
      <AppFormField size={6}><AppTextBox {...form.field.text("email")} inputType="email" label="Email" disabled={!!employee || form.disabled} required /></AppFormField>
      <AppFormField size={6}><AppSelect {...form.field.select("roleId")} label="Role" options={roles} required /></AppFormField>
      <AppFormField size={6}><AppSelect {...form.field.select("designationId")} label="Department" options={departments} required clearable /></AppFormField>
      <AppFormField size={6}><AppSelect {...form.field.select("departmentId")} label="Designation" options={designations} required clearable /></AppFormField>
    </AppDialogForm>
  );
}
