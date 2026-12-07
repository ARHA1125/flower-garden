import SumiVowsPreview from "@/templates/sumi-vows/SumiVowsPreview";
import { isSumiThemePresetKey } from "@/templates/sumi-vows/config/wedding";

export default async function SumiVowsTemplatePage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string }>;
}) {
  const params = await searchParams;
  const presetKey = isSumiThemePresetKey(params.theme)
    ? params.theme
    : "vermilion";

  return <SumiVowsPreview presetKey={presetKey} />;
}
