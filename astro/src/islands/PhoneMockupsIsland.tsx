import PhoneMockups from "@/components/PhoneMockups";
import type { MockupGroup } from "@/lib/mockup-groups";
import ToolFrame from "./ToolFrame";
import type { RootProps } from "./Root";

export default function PhoneMockupsIsland({ groups, ...p }: RootProps & { groups: MockupGroup[] }) {
  return (
    <ToolFrame {...p}>
      <PhoneMockups groups={groups} />
    </ToolFrame>
  );
}
