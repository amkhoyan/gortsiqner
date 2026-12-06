import { generateToolMetadata } from "@/lib/metadata";
import WorkoutTracker from "@/components/WorkoutTracker";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/workout-tracker");

export default function WorkoutTrackerPage() {
  return (
    <>
      <WorkoutTracker />
      <ToolSeoContent slug="workout-tracker" />
    </>
  );
}
