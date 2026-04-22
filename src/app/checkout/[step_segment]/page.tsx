import { notFound } from "next/navigation";
import { STEP_ORDER, type StepFormKey } from "./_components/index";
import StepRenderer from "./_components/form-renderer/StepRenderer";

type Props = {
  params: { step_segment: StepFormKey };
};

export function generateStaticParams() {
  return STEP_ORDER.map((segment) => ({ step_segment: segment }));
}

export default function FormStepPage({ params }: Props) {
  const step_segment = params.step_segment;

  if (!STEP_ORDER.includes(step_segment)) {
    notFound();
  }

  return <StepRenderer currentSegment={step_segment} />;
}