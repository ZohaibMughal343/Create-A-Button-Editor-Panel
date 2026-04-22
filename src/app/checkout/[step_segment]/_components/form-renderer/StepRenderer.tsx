"use client";

import { useRouter } from "next/navigation";
import { STEP_ORDER, type StepFormKey } from "../index";
import ProductStep from "../form-steps/ProductStep";
import DesignStep from "../form-steps/DesignStep";
import ShippingStep from "../form-steps/ShippingStep";

interface Props {
  currentSegment: StepFormKey;
}

export default function StepRenderer({ currentSegment }: Props) {
  const router = useRouter();

  const currentIndex = STEP_ORDER.indexOf(currentSegment);
  const nextSegment = STEP_ORDER[currentIndex + 1] as StepFormKey | undefined;
  const prevSegment = STEP_ORDER[currentIndex - 1] as StepFormKey | undefined;

  const goNextStepForm = () => {
    if (nextSegment) router.push(`/checkout/${nextSegment}`);
  };

  const goBackStepForm = () => {
    if (prevSegment) router.push(`/checkout/${prevSegment}`);
  };

  return (
    <>
      {currentSegment === "product"  && <ProductStep onNext={goNextStepForm} />}
      {currentSegment === "design"   && <DesignStep  onNext={goNextStepForm} onBack={goBackStepForm} />}
      {currentSegment === "shipping" && <ShippingStep onBack={goBackStepForm} />}
    </>
  );
}