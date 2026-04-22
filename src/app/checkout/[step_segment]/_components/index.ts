import { ComponentType } from "react";
import ProductStep, { type ProductStepProps } from "./form-steps/ProductStep";
import DesignStep, { type DesignStepProps } from "./form-steps/DesignStep";
import ShippingStep, { type ShippingStepProps } from "./form-steps/ShippingStep";


export type StepFormProps = ProductStepProps | DesignStepProps | ShippingStepProps;
export type StepFormKey = "product" | "design" | "shipping";

export type StepMeta = {
  label: string;
  component: ComponentType<any>;
};

export const STEPS: Record<StepFormKey, StepMeta> = {
  product: {
    label: "Product",
    component: ProductStep,
  },
  design: {
    label: "Design",
    component: DesignStep,
  },
  shipping: {
    label: "Shipping",
    component: ShippingStep,
  },
};

export const STEP_ORDER: StepFormKey[] = ["product", "design", "shipping"];