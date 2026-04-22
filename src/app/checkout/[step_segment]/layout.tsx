import { STEP_ORDER, type StepFormKey } from "./_components/index";
import { CheckoutStepper } from "./_components/form-stepper/Stepper";

type Props = {
  params: { step_segment: StepFormKey };
  children: React.ReactNode;
}

export default function FormLayout({ params, children }: Props) {
  const step_segment = params.step_segment;
  const currentIndex = STEP_ORDER.indexOf(step_segment as StepFormKey);

  return (
    <div className="bg-gray-50 flex items-center justify-center overflow-x-hidden">
      <div className="bg-white rounded-none shadow-md w-full max-w-7xl p-8 space-y-6">
        {/* Active Step Progress */}
        <CheckoutStepper currentStep={currentIndex + 1} wrapperStyle={{ margin: "0 -3.5rem" }} />

        {/* Active Step Component */}
        {children}
      </div>
    </div>
  );
}