import {
  config,
  isThemePresetKey,
} from "@/templates/royal-heirloom/config/wedding";
import RoyalHeirloomPreview from "@/templates/royal-heirloom/RoyalHeirloomPreview";

export default async function RoyalHeirloomTemplatePage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string }>;
}) {
  const params = await searchParams;
  const presetKey = isThemePresetKey(params.theme)
    ? params.theme
    : config.themePreset;

  return <RoyalHeirloomPreview presetKey={presetKey} />;
}
