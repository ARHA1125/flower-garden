import PolaroidDoodlePreview from "@/templates/polaroid-doodle/PolaroidDoodlePreview";
import { isPolaroidThemePresetKey } from "@/templates/polaroid-doodle/config/wedding";

export default async function PolaroidDoodleTemplatePage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string }>;
}) {
  const params = await searchParams;
  const presetKey = isPolaroidThemePresetKey(params.theme)
    ? params.theme
    : "sage";

  return <PolaroidDoodlePreview presetKey={presetKey} />;
}
