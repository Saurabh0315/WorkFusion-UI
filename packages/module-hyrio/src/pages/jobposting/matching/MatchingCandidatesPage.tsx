import { AppBadge, AppButton, AppCheckbox, AppDialog, AppErrorState, AppGrid, AppLoadingState, AppPageContainer, AppPageHeader, AppPanel, AppStack, AppText, AppTooltip, type AppTableColumn } from "@techraq/ui-react";
import { ApiError, appToast, changeCandidateStatusShortlisted, ConfirmDialog, DataTable, getJobPostingById, getMatchingCandidates, RequirePermission, sendJobNotificationToCandidate } from "@techraq-platform/platform";
import { ArrowLeft, CalendarClock, CircleCheck, Filter, MessageSquare, Send } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router";
import type { JobPostingListItem } from "../../../model";
import { inviteTone, inviteTooltip, jobStatusTone, readMatchingPage, type MatchingCandidate } from "./matchingData";
import { useQualifications } from "./useQualifications";
import { activeMatchingFilterCount, emptyMatchingFilters, MatchingFilters, type MatchingFilterValues } from "./MatchingFilters";

const Detail = ({ label, value }: { label: string; value?: string | number | null }) =>
  value === null || value === undefined || value === "" ? null : (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-sm">{value}</div>
    </div>
  );

/** Route /hyrio/job-postings/:id/candidates: the job post (getJobPostingById) and the candidates suggested for it. */
export function MatchingCandidatesPage() {
  const { id } = useParams();
  const [job, setJob] = useState<JobPostingListItem | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [candidates, setCandidates] = useState<MatchingCandidate[]>([]);
  const [total, setTotal] = useState(0);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<unknown>(null);
  const [filters, setFilters] = useState<MatchingFilterValues>(emptyMatchingFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [pending, setPending] = useState<number[]>([]);
  const [chooseOpen, setChooseOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [shortlisting, setShortlisting] = useState(false);
  const [ready, setReady] = useState(false);
  const [reload, setReload] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const load = useCallback(async () => {
    setError(null);
    setJob(null);
    setReady(false);
    try {
      const raw = await getJobPostingById(id ?? "");
      const outer = raw as { result?: unknown } | null;
      const detail = (outer && typeof outer === "object" && "result" in outer && outer.result ? outer.result : raw) as JobPostingListItem | null;
      if (!detail) throw new Error("This job post was not found.");
      setJob(detail);
    } catch (err) {
      setError(err);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // The qualification list gives the ids the API wants; the job only holds the name, so it is matched to an id here.
  const { options: qualificationChoices, loading: qualificationsLoading } = useQualifications();

  // The filters start from what the job asks for; Reset clears them all. The first request waits until they are set.
  useEffect(() => {
    if (!job || qualificationsLoading || ready) return;
    const plain = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
    const wanted = plain(job.requiredQualification ?? "");
    setFilters({
      search: "",
      skillIds: (job.primarySkillIds ?? []).map(String),
      qualification: (wanted && qualificationChoices.find((o) => plain(o.label) === wanted)?.value) || null,
      experience: job.requiredExperience ?? null,
      noticePeriod: job.noticePeriod ?? null,
    });
    setPage(1);
    setReady(true);
  }, [job, qualificationsLoading, qualificationChoices, ready]);

  // Everything the filters hold goes to the API; Reset sends them all empty, which asks for the unfiltered list.
  useEffect(() => {
    if (!job || !ready) return;
    let current = true;
    // The whole object is always sent: a filter that is not set goes as empty (text "", list [], number null).
    const body = {
      pageSize,
      pageNumber: page,
      jobId: Number(job.entityId ?? id),
      skillIds: filters.skillIds.map(Number),
      globalsearchtext: filters.search.trim(),
      experienceFrom: filters.experience,
      experienceTo: null,
      qualification: filters.qualification ? [Number(filters.qualification)] : [],
      location: "",
      noticePeriod: filters.noticePeriod,
      currentCompany: "",
      candidateSourceIds: [] as number[],
    };
    setLoadingList(true);
    setListError(null);
    getMatchingCandidates<unknown>(body)
      .then((res) => {
        if (!current) return;
        const result = readMatchingPage(res);
        setCandidates(result.items);
        setTotal(result.total);
        setSelected([]);
      })
      .catch((err) => current && setListError(err))
      .finally(() => current && setLoadingList(false));
    return () => {
      current = false;
    };
  }, [job, ready, id, filters, page, pageSize, reload]);

  const pageRows = candidates;
  const pageIds = pageRows.map((r) => r.candidateId);
  const allSelected = pageIds.length > 0 && pageIds.every((i) => selected.includes(i));
  const someSelected = pageIds.some((i) => selected.includes(i));
  const toggle = (cid: number) => setSelected((s) => (s.includes(cid) ? s.filter((x) => x !== cid) : [...s, cid]));

  const askAction = (ids: number[]) => {
    if (!ids.length) return;
    setPending(ids);
    const picked = candidates.filter((x) => ids.includes(x.candidateId));
    // Already shortlisted: go straight to the invitation confirmation.
    if (picked.every((x) => x.inviteStatus === "Shortlisted")) setInviteOpen(true);
    else setChooseOpen(true);
  };

  const update = (ids: number[], status: (c: MatchingCandidate) => MatchingCandidate["inviteStatus"]) => {
    setCandidates((all) => all.map((x) => (ids.includes(x.candidateId) ? { ...x, inviteStatus: status(x) } : x)));
    setSelected([]);
    setPending([]);
  };

  const pendingCandidates = candidates.filter((x) => pending.includes(x.candidateId));
  const resends = pendingCandidates.filter((x) => x.inviteStatus === "Invitation Sent" || x.inviteStatus === "Resent");
  const firsts = pendingCandidates.filter((x) => !resends.includes(x));

  const paged = {
    state: { page, pageSize, sort: undefined, search: filters.search },
    update: () => undefined,
    query: { data: { items: pageRows, totalCount: total }, error: listError, isPending: loadingList, refetch: async () => setReload((n) => n + 1) },
    server: {
      totalCount: total,
      page,
      pageSize,
      sort: undefined,
      stale: false,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => {
        setPageSize(size);
        setPage(1);
      },
      onSortChange: () => undefined,
    },
  } as unknown as Parameters<typeof DataTable<MatchingCandidate>>[0]["paged"];

  const columns: AppTableColumn<MatchingCandidate>[] = [
    {
      id: "select",
      header: "Select",
      enableSorting: false,
      size: 80,
      cell: ({ row }) => <AppCheckbox label={`Select ${row.original.name}`} hideLabel checked={selected.includes(row.original.candidateId)} onCheckedChange={() => toggle(row.original.candidateId)} />,
    },
    { id: "name", header: "Name", accessorKey: "name", enableSorting: false, size: 170 },
    { id: "email", header: "Email", accessorKey: "email", enableSorting: false, size: 230 },
    { id: "mobile", header: "Mobile", accessorKey: "mobileNumber", enableSorting: false, size: 130 },
    { id: "experience", header: "Experience (years)", enableSorting: false, size: 150, cell: ({ row }) => row.original.experience === null ? "—" : `${row.original.experience} yrs` },
    { id: "skill", header: "Primary Skill", accessorKey: "primarySkill", enableSorting: false, size: 170 },
    {
      id: "invite",
      header: "Invitation Status",
      enableSorting: false,
      size: 170,
      cell: ({ row }) => (
        <AppTooltip content={inviteTooltip[row.original.inviteStatus]}>
          <span>
            <AppBadge tone={inviteTone[row.original.inviteStatus]} dot>
              {row.original.inviteStatus}
            </AppBadge>
          </span>
        </AppTooltip>
      ),
    },
    { id: "interview", header: "Interview Status", enableSorting: false, size: 150, cell: ({ row }) => row.original.interviewStatus || "—" },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      align: "center",
      size: 130,
      cell: ({ row }) => {
        const cand = row.original;
        const sent = cand.inviteStatus === "Invitation Sent" || cand.inviteStatus === "Resent";
        const invited = cand.inviteStatus !== "Not Sent";
        return (
          <div className="flex items-center justify-center gap-0.5 [--tr-button-height:2rem]">
            <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`${sent ? "Resend" : "Send"} job invitation to ${cand.name}`} onClick={() => askAction([cand.candidateId])}>
              <Send aria-hidden="true" />
            </AppButton>
            {invited ? (
              <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`${cand.hasInterview ? "Reschedule" : "Schedule"} interview for ${cand.name}`} onClick={() => appToast.info(cand.hasInterview ? "Reschedule interview" : "Schedule interview", { description: `${cand.name}: scheduling opens here once it is connected.` })}>
                <CalendarClock aria-hidden="true" />
              </AppButton>
            ) : null}
            {invited ? (
              <AppButton iconOnly size="sm" variant="ghost" ariaLabel={`Feedback for ${cand.name}`} onClick={() => appToast.info("Interview feedback", { description: `${cand.name}: feedback opens here once it is connected.` })}>
                <MessageSquare aria-hidden="true" />
              </AppButton>
            ) : null}
          </div>
        );
      },
    },
  ];

  const count = activeMatchingFilterCount(filters);

  return (
    <AppPageContainer width="wide">
      <AppPageHeader title="View Suitable Candidates" subtitle={job ? `For ${job.jobTitle}` : undefined} actions={<AppButton variant="outline" startIcon={<ArrowLeft aria-hidden />} href="/hyrio/job-postings">Back to job postings</AppButton>} />
      <RequirePermission permission="hyrio.jobpostings.read">
        {error ? <AppErrorState error={error} onRetry={() => void load()} backHref="/hyrio/job-postings" backLabel="Back to job postings" /> : null}
        {!error && !job ? <AppLoadingState label="Loading job post" /> : null}
        {job ? (
          <AppStack gap="lg">
            <AppPanel>
              <AppStack gap="md">
                <AppStack direction="row" gap="md" align="center" wrap>
                  <AppText variant="strong">{job.jobTitle}</AppText>
                  {job.jobPostWfStatusType ? <AppBadge tone={jobStatusTone(job.jobPostWfStatusType)} dot>{job.jobPostWfStatusType}</AppBadge> : null}
                  {job.jobCode ? <AppText variant="muted">Job Code: {job.jobCode}</AppText> : null}
                </AppStack>
                <AppGrid columns={{ base: 2, md: 3, xl: 5 }}>
                  <Detail label="Project" value={job.projectName} />
                  <Detail label="Client" value={job.clientName} />
                  <Detail label="Job Type" value={job.jobType} />
                  <Detail label="Work Mode" value={job.workMode} />
                  <Detail label="Location" value={job.workLocation} />
                  <Detail label="Department" value={job.departmentName} />
                  <Detail label="Experience (yrs)" value={job.requiredExperience} />
                  <Detail label="Primary Skill" value={job.primarySkillName} />
                  <Detail label="Positions" value={job.numberOfPositions} />
                </AppGrid>
              </AppStack>
            </AppPanel>

            <AppStack direction="row" gap="sm" justify="between" align="center" wrap>
              <AppCheckbox label="Select all on this page" checked={allSelected} indeterminate={someSelected && !allSelected} disabled={pageIds.length === 0} onCheckedChange={(on) => setSelected((s) => (on ? Array.from(new Set([...s, ...pageIds])) : s.filter((x) => !pageIds.includes(x))))} />
              <AppStack direction="row" gap="sm" align="center" wrap>
              <AppButton variant="outline" startIcon={<Filter aria-hidden="true" />} badgeCount={count || undefined} onClick={() => setFiltersOpen(true)}>
                {count ? `Filters · ${count}` : "Filters"}
              </AppButton>
              <AppButton startIcon={<Send aria-hidden="true" />} disabled={selected.length === 0} onClick={() => askAction(selected)}>
                {selected.length ? `Send Invitation (${selected.length})` : "Send Invitation"}
              </AppButton>
              </AppStack>
            </AppStack>

            <DataTable<MatchingCandidate>
              id="hyrio-matching-candidates"
              label="Matching candidates"
              itemName="candidates"
              resizable={false}
              columns={columns}
              paged={paged}
              getRowId={(r) => String(r.candidateId)}
              getRowLabel={(r) => r.name}
              emptyState={{ title: "No candidates match", description: "Try another search or reset the filters." }}
            />
          </AppStack>
        ) : null}
      </RequirePermission>

      <MatchingFilters
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        values={filters}
        qualificationOptions={qualificationChoices}
        onApply={(v) => {
          setFilters(v);
          setPage(1);
        }}
      />

      <AppDialog
        open={chooseOpen}
        onOpenChange={(open) => {
          setChooseOpen(open);
          if (!open) setPending([]);
        }}
        title="Confirmation Message"
        description={`What would you like to do with ${pending.length} selected candidate(s)?`}
        footer={<AppButton variant="outline" onClick={() => { setChooseOpen(false); setPending([]); }}>Cancel</AppButton>}
      >
        <AppStack gap="md">
          <AppButton variant="outline" startIcon={<Send aria-hidden />} onClick={() => { setChooseOpen(false); setInviteOpen(true); }}>
            Share Job Invitation
          </AppButton>
          <AppText variant="muted">Send an invitation email to the selected candidates.</AppText>
          <AppButton
            variant="outline"
            startIcon={<CircleCheck aria-hidden />}
            loading={shortlisting}
            onClick={async () => {
              // TEMPORARY: shows in the browser console when the button handler runs.
              console.log("[shortlist v1] clicked", { job: job?.entityId, pending });
              if (!job) return;
              const ids = pending;
              setShortlisting(true);
              try {
                await changeCandidateStatusShortlisted({ jobEntityId: Number(job.entityId ?? id), candidateIds: ids });
              } catch (err) {
                appToast.error(err instanceof ApiError && err.detail ? err.detail : "Couldn't change the status to shortlisted.");
                return;
              } finally {
                setShortlisting(false);
              }
              update(ids, (x) => (x.inviteStatus === "Not Sent" ? "Shortlisted" : x.inviteStatus));
              setChooseOpen(false);
              appToast.success(`${ids.length} candidate(s) shortlisted`);
              setReload((r) => r + 1);
            }}
          >
            Change Status to Shortlisted
          </AppButton>
          <AppText variant="muted">Only update the recruitment status. No email will be sent.</AppText>
        </AppStack>
      </AppDialog>

      <ConfirmDialog
        open={inviteOpen}
        onOpenChange={(open) => {
          setInviteOpen(open);
          if (!open) setPending([]);
        }}
        title="Send job invitation?"
        message={[
          `Send a job invitation to ${pending.length} candidate(s)${job?.jobTitle ? ` for "${job.jobTitle}"` : ""}?`,
          firsts.length ? `New invitation (${firsts.length}): ${firsts.map((x) => x.name).join(", ")}.` : "",
          resends.length ? `Previously invited, will be sent again (${resends.length}): ${resends.map((x) => x.name).join(", ")}.` : "",
        ].filter(Boolean).join(" ")}
        confirmLabel="Send"
        onConfirm={async () => {
          if (!job) return;
          const n = pending.length;
          const body = pendingCandidates.map((c) => ({
            candidateCommStatusId: c.commStatusId,
            candidateEmail: c.email,
            candidateId: c.candidateId,
            candidateName: c.name,
            experience: c.experience ?? 0,
            jobEntityId: Number(job.entityId ?? id),
            jobId: job.jobId ?? "",
            jobTitle: job.jobTitle,
            jobTypeId: job.jobTypeId ?? 0,
            jobTypeName: job.jobType ?? "",
            locationId: job.locationId ?? 0,
            locationName: job.workLocation ?? "",
            skillId: job.primarySkillIds?.[0] ?? 0,
            skillName: job.primarySkillName?.split(",")[0]?.trim() ?? "",
            workeModeId: job.workModeId ?? 0,
            workModeName: job.workMode ?? "",
            departmentName: job.departmentName ?? "",
            baseUrl: window.location.origin,
            actionedBy: 0,
          }));
          try {
            await sendJobNotificationToCandidate(body);
          } catch (err) {
            appToast.error(err instanceof ApiError && err.detail ? err.detail : "Couldn't send the job invitation.");
            throw err;
          }
          update(pending, (x) => (x.inviteStatus === "Invitation Sent" || x.inviteStatus === "Resent" ? "Resent" : "Invitation Sent"));
          appToast.success(`Job invitation sent to ${n} candidate(s)`);
          setReload((r) => r + 1);
        }}
      />
    </AppPageContainer>
  );
}
