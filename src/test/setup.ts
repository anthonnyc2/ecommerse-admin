import "@testing-library/jest-dom";

// Global mock for ResizeObserver (missing in JSDOM)
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

global.ResizeObserver = ResizeObserverMock;
