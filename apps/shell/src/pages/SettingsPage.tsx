import {
  AppAlert,
  AppBadge,
  AppButton,
  AppGrid,
  AppGridItem,
  AppPageContainer,
  AppPageHeader,
  AppPanel,
  AppProgressBar,
  AppSegmentedChoice,
  AppStack,
  AppSwatchPicker,
  AppText,
  AppTextBox,
  useThemeMode,
} from "@techraq/ui-react";
import { resetThemePrefs, setThemePrefs, useAppDispatch, useAppSelector, type ControlSize } from "@techraq-platform/platform";
import { Check, RotateCcw } from "lucide-react";
import { useMemo } from "react";
import { buildTheme, controlSizeChoices, defaults, primaryChoices, radiusChoices, sidebarChoices, themePresets } from "../theme";

const modeChoices = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Auto" },
];

/** Settings: the person's own look for the app. Every change applies at once (watch the preview and the page) and is remembered on this device. */
export function SettingsPage() {
  const dispatch = useAppDispatch();
  const prefs = useAppSelector((state) => state.theme);
  const { mode, setMode } = useThemeMode({ storageKey: "app-theme" });

  const primary = prefs.primary ?? defaults.primary;
  const navBg = prefs.navBg ?? defaults.navBg;
  const preset = themePresets.find((p) => p.primary.toLowerCase() === primary.toLowerCase() && p.navBg.toLowerCase() === navBg.toLowerCase())?.id ?? "custom";
  const isDefault = prefs.primary === null && prefs.navBg === null && prefs.radius === null && prefs.controlSize === null;

  // A chosen colour that cannot be made readable is kept but reported, never silently shipped.
  const problems = useMemo(() => buildTheme(prefs).warnings.filter((w) => !w.adjusted), [prefs]);

  return (
    <AppPageContainer width="wide">
      <AppPageHeader
        title="Settings"
        subtitle="Make the app yours. Changes apply as you make them and are saved on this device."
        actions={
          <AppButton variant="outline" startIcon={<RotateCcw aria-hidden="true" />} disabled={isDefault} onClick={() => dispatch(resetThemePrefs())}>
            Reset to default
          </AppButton>
        }
      />
      <AppGrid columns={{ base: 1, lg: 12 }} gap={6}>
        <AppGridItem span={{ base: 1, lg: 7 }}>
          <AppStack gap="lg">
            <AppPanel title="Quick themes" subtitle="Start from a ready-made look, then fine-tune it below.">
              <AppSegmentedChoice
                label="Theme"
                hideLabel
                size="lg"
                options={[...themePresets.map((p) => ({ value: p.id, label: p.label })), { value: "custom", label: "Custom", disabled: preset !== "custom" }]}
                value={preset}
                onValueChange={(id) => {
                  const chosen = themePresets.find((p) => p.id === id);
                  if (chosen) dispatch(setThemePrefs({ primary: chosen.primary, navBg: chosen.navBg }));
                }}
              />
            </AppPanel>

            <AppPanel title="Colours" subtitle="Pick from the swatches or add your own.">
              <AppStack gap="lg">
                <AppSwatchPicker
                  label="Brand colour"
                  helperText="Buttons, links and the active menu item."
                  swatches={primaryChoices}
                  allowCustom
                  size="lg"
                  value={primary}
                  onValueChange={(value) => dispatch(setThemePrefs({ primary: value }))}
                />
                <AppSwatchPicker
                  label="Sidebar"
                  helperText="The navigation panel on the left."
                  swatches={sidebarChoices}
                  allowCustom
                  size="lg"
                  value={navBg}
                  onValueChange={(value) => dispatch(setThemePrefs({ navBg: value }))}
                />
                {problems.length > 0 ? (
                  <AppAlert tone="warning" title="Some colours may be hard to read">
                    {problems[0]?.message}
                  </AppAlert>
                ) : null}
              </AppStack>
            </AppPanel>

            <AppPanel title="Display" subtitle="Light or dark, and how roomy the app feels.">
              <AppStack gap="lg">
                <AppSegmentedChoice label="Colour mode" options={modeChoices} value={mode} onValueChange={(value) => setMode(value as "light" | "dark" | "system")} />
                <AppSegmentedChoice
                  label="Corners"
                  options={radiusChoices}
                  value={String(prefs.radius ?? defaults.radius)}
                  onValueChange={(radius) => dispatch(setThemePrefs({ radius: Number(radius) }))}
                />
                <AppSegmentedChoice
                  label="Field size"
                  options={controlSizeChoices}
                  value={prefs.controlSize ?? defaults.controlSize}
                  onValueChange={(controlSize) => dispatch(setThemePrefs({ controlSize: controlSize as ControlSize }))}
                />
              </AppStack>
            </AppPanel>
          </AppStack>
        </AppGridItem>

        <AppGridItem span={{ base: 1, lg: 5 }}>
          <AppPanel title="Preview" subtitle="How your choices look on real controls.">
            <AppStack gap="lg">
              <AppStack direction="row" gap="md" wrap>
                <AppButton startIcon={<Check aria-hidden="true" />}>Primary</AppButton>
                <AppButton variant="outline">Outline</AppButton>
                <AppButton variant="ghost">Ghost</AppButton>
              </AppStack>
              <AppStack direction="row" gap="sm" wrap>
                <AppBadge tone="ok" dot>
                  Active
                </AppBadge>
                <AppBadge tone="warn" dot>
                  Pending
                </AppBadge>
                <AppBadge tone="bad" dot>
                  Overdue
                </AppBadge>
                <AppBadge tone="info">Info</AppBadge>
              </AppStack>
              <AppTextBox inputType="text" label="Sample field" defaultValue="Sneha Reddy" helperText="Inputs follow the corners and size you pick." />
              <AppProgressBar label="Timesheet" value={77} valueText="38.5 / 50 h" />
              <AppText variant="muted">The sidebar and top bar update right away. Your choices are kept for next time.</AppText>
            </AppStack>
          </AppPanel>
        </AppGridItem>
      </AppGrid>
    </AppPageContainer>
  );
}
