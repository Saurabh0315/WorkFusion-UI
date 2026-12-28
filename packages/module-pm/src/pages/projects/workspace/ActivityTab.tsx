import { AppPanel, AppSelect, AppStack, AppText, AppTimeline } from "@techraq/ui-react";
import { useState } from "react";
import { SectionHead } from "./parts";
import type { TabProps } from "./tab";
import { activityAreas } from "./types";

/** Activity: everything that changed in the project, newest first, grouped by day, filterable by area. */
export function ActivityTab({ ws }: TabProps) {
  const [area, setArea] = useState<string | null>("");
  const list = ws.activity.filter((a) => !area || a.area === area);
  const days = [...new Set(list.map((a) => a.day))];

  return (
    <AppStack gap="md">
      <SectionHead
        title="Activity"
        subtitle="Everything that changed in this project, newest first."
        actions={<AppSelect label="Area" hideLabel options={activityAreas.map((a) => ({ value: a.value, label: a.label }))} value={area ?? ""} onValueChange={setArea} width="sm" />}
      />
      <AppPanel>
        {list.length ? (
          <AppStack gap="lg">
            {days.map((day) => (
              <AppStack key={day} gap="sm">
                <AppText variant="strong">{day.toUpperCase()}</AppText>
                <AppTimeline
                  label={`Activity on ${day}`}
                  items={list.filter((a) => a.day === day).map((a) => ({ id: a.id, whenText: a.time, who: a.who, person: { name: a.who }, text: a.text, tone: "info" as const }))}
                />
              </AppStack>
            ))}
          </AppStack>
        ) : (
          <AppText variant="muted">No activity of this type yet.</AppText>
        )}
      </AppPanel>
    </AppStack>
  );
}
