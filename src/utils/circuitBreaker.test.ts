import { CircuitBreaker, CircuitState } from "../utils/circuitBreaker";

describe("CircuitBreaker", () => {
  let circuitBreaker: CircuitBreaker;

  beforeEach(() => {
    circuitBreaker = new CircuitBreaker({
      failureThreshold: 3,
      successThreshold: 2,
      timeout: 100, // Short timeout for testing
    });
  });

  it("should start in CLOSED state", () => {
    expect(circuitBreaker.getState()).toBe(CircuitState.CLOSED);
  });

  it("should execute successfully in CLOSED state", async () => {
    const mockFn = jest.fn().mockResolvedValue("success");

    const result = await circuitBreaker.execute(mockFn);

    expect(result).toBe("success");
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it("should transition to OPEN after threshold failures", async () => {
    const mockFn = jest.fn().mockRejectedValue(new Error("Failed"));

    for (let i = 0; i < 3; i++) {
      try {
        await circuitBreaker.execute(mockFn);
      } catch (e) {
        // Expected to fail
      }
    }

    expect(circuitBreaker.getState()).toBe(CircuitState.OPEN);
  });

  it("should reject requests when OPEN", async () => {
    const mockFn = jest.fn().mockRejectedValue(new Error("Failed"));

    // Open the circuit
    for (let i = 0; i < 3; i++) {
      try {
        await circuitBreaker.execute(mockFn);
      } catch (e) {
        // Expected
      }
    }

    // Try to execute when open
    await expect(circuitBreaker.execute(mockFn)).rejects.toThrow(
      "Circuit breaker is OPEN"
    );
  });

  it("should transition to HALF_OPEN after timeout", async () => {
    const mockFn = jest.fn().mockRejectedValue(new Error("Failed"));

    // Open the circuit
    for (let i = 0; i < 3; i++) {
      try {
        await circuitBreaker.execute(mockFn);
      } catch (e) {
        // Expected
      }
    }

    // Wait for timeout
    await new Promise((resolve) => setTimeout(resolve, 150));

    // Reset mock for successful execution
    mockFn.mockResolvedValue("success");

    // This should transition to HALF_OPEN
    const result = await circuitBreaker.execute(mockFn);

    expect(result).toBe("success");
    expect(circuitBreaker.getState()).toBe(CircuitState.HALF_OPEN);
  });

  it("should close after enough successes in HALF_OPEN", async () => {
    const mockFn = jest.fn().mockRejectedValue(new Error("Failed"));

    // Open the circuit
    for (let i = 0; i < 3; i++) {
      try {
        await circuitBreaker.execute(mockFn);
      } catch (e) {
        // Expected
      }
    }

    // Wait for timeout
    await new Promise((resolve) => setTimeout(resolve, 150));

    // Reset mock for successful execution
    mockFn.mockResolvedValue("success");

    // Execute enough times to close
    await circuitBreaker.execute(mockFn);
    await circuitBreaker.execute(mockFn);

    expect(circuitBreaker.getState()).toBe(CircuitState.CLOSED);
  });
});
