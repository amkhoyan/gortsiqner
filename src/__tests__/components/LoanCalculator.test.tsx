import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoanCalculator from "@/components/LoanCalculator";

describe("LoanCalculator", () => {
  it("reads the term in months: 10 000 at 12% for 12 months is 888.49 a month", async () => {
    const user = userEvent.setup();
    render(<LoanCalculator />);
    const amount = screen.getByLabelText(/loan amount/i);
    await user.clear(amount);
    await user.type(amount, "10000");
    const rate = screen.getByLabelText(/annual interest rate/i);
    await user.clear(rate);
    await user.type(rate, "12");
    const term = screen.getByLabelText(/loan term/i);
    await user.clear(term);
    await user.type(term, "12");
    expect(screen.getByTestId("loan-monthly")).toHaveTextContent("$888.49");
    expect(screen.getByText(/12 payments/i)).toBeInTheDocument();
  });
});
